<?php
require __DIR__ . '/../../src/bootstrap.php';
$uid = require_login();               // 401 JSON if there is no session

const MAX_BOOKINGS = 5;
const MIN_SEATS    = 1;
const MAX_SEATS    = 4;

// ---------- Helpers ----------
function booking_select(): string
{
    return 'SELECT b.id, b.trip_id, b.passenger_name, b.seats,
                   t.code, t.trip_date, t.origin, t.destination, t.departure,
                   t.duration_min, t.arrival, t.next_day, t.fare, t.bus_type
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id';
}

function format_booking(array $r): array
{
    return [
        'id'            => (int) $r['id'],
        'tripId'        => (int) $r['trip_id'],
        'passengerName' => $r['passenger_name'],
        'seats'         => (int) $r['seats'],
        'code'          => $r['code'],
        'date'          => $r['trip_date'],
        'origin'        => $r['origin'],
        'destination'   => $r['destination'],
        'departure'     => $r['departure'],
        'durationMin'   => (int) $r['duration_min'],
        'arrival'       => $r['arrival'],
        'nextDay'       => (bool) $r['next_day'],
        'fare'          => (int) $r['fare'],
        'type'          => $r['bus_type'],
        'departed'      => strtotime($r['trip_date'] . ' ' . $r['departure']) < time(),
    ];
}

// One booking, but only if it belongs to this user (ownership check)
function fetch_booking(PDO $conn, int $id, int $uid): ?array
{
    $stmt = $conn->prepare(booking_select() . ' WHERE b.id = :id AND b.user_id = :uid');
    $stmt->execute([':id' => $id, ':uid' => $uid]);
    $row = $stmt->fetch();
    return $row ? format_booking($row) : null;
}

// This user's bookings whose bus has not departed yet
function active_bookings(PDO $conn, int $uid): array
{
    $stmt = $conn->prepare(booking_select() . ' WHERE b.user_id = :uid ORDER BY t.trip_date, t.departure');
    $stmt->execute([':uid' => $uid]);
    $all = array_map('format_booking', $stmt->fetchAll());
    return array_values(array_filter($all, fn(array $b): bool => !$b['departed']));
}

// Accepts 5 or "5", rejects everything else (true, 5.5, "abc", arrays)
function int_value(mixed $v): ?int
{
    if (is_int($v)) return $v;
    if (is_string($v) && ctype_digit($v)) return (int) $v;
    return null;
}

// Validates passenger_name and seats; sends a 422 and stops if they are wrong
function validated_fields(array $in): array
{
    $name = isset($in['passenger_name']) && is_string($in['passenger_name']) ? trim($in['passenger_name']) : '';
    if (!preg_match("/^[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]{0,59}$/u", $name))
        //regex for name validation
    {
        json_response(['error' => "Passenger name is required (letters, spaces, . ' - only, max 60 characters)."], 422);
    }

    $seats = int_value($in['seats'] ?? null);
    if ($seats === null || $seats < MIN_SEATS || $seats > MAX_SEATS) {
        json_response(['error' => 'Seats must be a whole number from ' . MIN_SEATS . ' to ' . MAX_SEATS . '.'], 422);
    }
    return [$name, $seats];
}

// Routing endpoint
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    json_response(['bookings' => active_bookings($conn, $uid)]);
}

if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    json_response(['error' => 'Method not allowed'], 405);
}

check_csrf();                          // 403 JSON if the token is missing or wrong
$in = read_json_body();

// create end point
if ($method === 'POST') {
    $tripId = int_value($in['trip_id'] ?? null);
    if ($tripId === null || $tripId < 1) {
        json_response(['error' => 'A valid trip is required.'], 422);
    }
    [$name, $seats] = validated_fields($in);

    $stmt = $conn->prepare('SELECT trip_date, departure FROM trips WHERE id = :id');
    $stmt->execute([':id' => $tripId]);
    $trip = $stmt->fetch();
    if (!$trip) {
        json_response(['error' => 'Trip not found.'], 404);
    }
    if (strtotime($trip['trip_date'] . ' ' . $trip['departure']) < time()) {
        json_response(['error' => 'This bus has already departed and cannot be booked.'], 422);
    }
    if (count(active_bookings($conn, $uid)) >= MAX_BOOKINGS) {
        json_response(['error' => 'Booking limit reached: you can only keep ' . MAX_BOOKINGS . ' bookings. Delete one to book another bus.'], 422);
    }

    $stmt = $conn->prepare('SELECT 1 FROM bookings WHERE user_id = :uid AND trip_id = :tid');
    $stmt->execute([':uid' => $uid, ':tid' => $tripId]);
    if ($stmt->fetch()) {
        json_response(['error' => 'You have already booked this bus.'], 409);
    }

    try {
        $stmt = $conn->prepare(
            'INSERT INTO bookings (user_id, trip_id, passenger_name, seats)
             VALUES (:uid, :tid, :name, :seats)'
        );
        $stmt->execute([':uid' => $uid, ':tid' => $tripId, ':name' => $name, ':seats' => $seats]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {   // UNIQUE constraint (double click / race)
            json_response(['error' => 'You have already booked this bus.'], 409);
        }
        error_log('Booking insert failed: ' . $e->getMessage());
        json_response(['error' => 'Could not save the booking.'], 500);
    }

    json_response(['booking' => fetch_booking($conn, (int) $conn->lastInsertId(), $uid)], 201);
}

// UPDATE end point
if ($method === 'PUT') {
    $id = int_value($in['id'] ?? null);
    if ($id === null || $id < 1) {
        json_response(['error' => 'A valid booking id is required.'], 422);
    }
    [$name, $seats] = validated_fields($in);

    $existing = fetch_booking($conn, $id, $uid);
    if ($existing === null) {
        json_response(['error' => 'Booking not found.'], 404);   // also returned for other users' bookings
    }
    if ($existing['departed']) {
        json_response(['error' => 'This bus has already departed and cannot be changed.'], 422);
    }

    $stmt = $conn->prepare(
        'UPDATE bookings SET passenger_name = :name, seats = :seats
         WHERE id = :id AND user_id = :uid'
    );
    $stmt->execute([':name' => $name, ':seats' => $seats, ':id' => $id, ':uid' => $uid]);

    json_response(['booking' => fetch_booking($conn, $id, $uid)]);
}

// delete endpoint
$id = int_value($_GET['id'] ?? ($in['id'] ?? null));
if ($id === null || $id < 1) {
    json_response(['error' => 'A valid booking id is required.'], 422);
}

$stmt = $conn->prepare('DELETE FROM bookings WHERE id = :id AND user_id = :uid');
$stmt->execute([':id' => $id, ':uid' => $uid]);
if ($stmt->rowCount() === 0) {
    json_response(['error' => 'Booking not found.'], 404);
}
json_response(['deleted' => true, 'id' => $id]);