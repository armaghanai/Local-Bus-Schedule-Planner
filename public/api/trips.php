<?php
require __DIR__ . '/../../src/bootstrap.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Method not allowed'], 405);
}

// --- City lists for the dropdowns: GET api/trips.php?meta=cities -------------
if (($_GET['meta'] ?? '') === 'cities') {
    json_response([
        'origins'      => $conn->query('SELECT DISTINCT origin FROM trips ORDER BY origin')->fetchAll(PDO::FETCH_COLUMN),
        'destinations' => $conn->query('SELECT DISTINCT destination FROM trips ORDER BY destination')->fetchAll(PDO::FETCH_COLUMN),
    ]);
}

// --- Read and validate filters (server-side; browser checks are not enough) --
function query_param(string $key): string
{
    $value = $_GET[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

$origin      = query_param('origin');
$destination = query_param('destination');
$date        = query_param('date');
$time        = query_param('time');
$maxFare     = query_param('maxFare');
$busType     = query_param('busType');
$sort        = query_param('sort') ?: 'departure';

if (mb_strlen($origin) > 50 || mb_strlen($destination) > 50) {
    json_response(['error' => 'City name is too long.'], 422);
}
if ($origin !== '' && $origin === $destination) {
    json_response(['error' => 'Origin and destination cannot be the same.'], 422);
}
if ($date !== '') {
    $d = DateTime::createFromFormat('!Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) {
        json_response(['error' => 'Date must be in YYYY-MM-DD format.'], 422);
    }
}
if ($time !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
    json_response(['error' => 'Time must be in HH:MM format.'], 422);
}
if ($maxFare !== '' && (!ctype_digit($maxFare) || (int) $maxFare > 1000000)) {
    json_response(['error' => 'Maximum fare must be a whole number of 0 or more.'], 422);
}
if ($busType !== '' && !in_array($busType, ['Standard', 'Executive', 'Executive Plus'], true)) {
    json_response(['error' => 'Unknown bus type.'], 422);
}

// ORDER BY cannot use placeholders, so only these fixed strings are ever used
$sortOptions = [
    'departure' => 'trip_date ASC, departure ASC',
    'fare'      => 'fare ASC, trip_date ASC, departure ASC',
    'duration'  => 'duration_min ASC, trip_date ASC, departure ASC',
];
if (!isset($sortOptions[$sort])) {
    json_response(['error' => 'Unknown sort option.'], 422);
}

// --- Build the query with placeholders only ---------------------------------
$where  = [];
$params = [];

if ($origin !== '')      { $where[] = 'origin = :origin';           $params[':origin'] = $origin; }
if ($destination !== '') { $where[] = 'destination = :destination'; $params[':destination'] = $destination; }
if ($date !== '')        { $where[] = 'trip_date = :date';          $params[':date'] = $date; }
if ($time !== '')        { $where[] = 'departure >= :time';         $params[':time'] = $time; }
if ($maxFare !== '')     { $where[] = 'fare <= :fare';              $params[':fare'] = (int) $maxFare; }
if ($busType !== '')     { $where[] = 'bus_type = :type';           $params[':type'] = $busType; }

$sql = 'SELECT id, code, trip_date, origin, destination, departure, duration_min, arrival, next_day, fare, bus_type
        FROM trips'
     . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
     . ' ORDER BY ' . $sortOptions[$sort];

$stmt = $conn->prepare($sql);
$stmt->execute($params);

$now   = time();
$trips = array_map(function (array $r) use ($now): array {
    return [
        'id'          => (int) $r['id'],
        'code'        => $r['code'],
        'date'        => $r['trip_date'],
        'origin'      => $r['origin'],
        'destination' => $r['destination'],
        'departure'   => $r['departure'],
        'durationMin' => (int) $r['duration_min'],
        'arrival'     => $r['arrival'],
        'nextDay'     => (bool) $r['next_day'],
        'fare'        => (int) $r['fare'],
        'type'        => $r['bus_type'],
        'departed'    => strtotime($r['trip_date'] . ' ' . $r['departure']) < $now,
    ];
}, $stmt->fetchAll());

json_response(['count' => count($trips), 'trips' => $trips]);