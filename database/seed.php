<?php
//represents the initial hardcoded data that was in assign1 which was in script js

date_default_timezone_set('Asia/Karachi');
require __DIR__ . '/../config/db.php';   // gives $conn

// 1. Drop old tables (bookings first because it references the others)
$conn->exec('PRAGMA foreign_keys = OFF');
$conn->exec('DROP TABLE IF EXISTS bookings');
$conn->exec('DROP TABLE IF EXISTS trips');
$conn->exec('DROP TABLE IF EXISTS users');
$conn->exec('PRAGMA foreign_keys = ON');

// 2. Recreate tables from schema.sql
$conn->exec(file_get_contents(__DIR__ . '/schema.sql'));


// 3. Trips: [code, dayOffset, origin, destination, departure, durationMin, arrival, nextDay, fare, type]
$trips = [
    ['FM-01', 6, 'Rawalpindi', 'Peshawar',   '05:00', 120,  '07:00', 0, 900,  'Standard'],
    ['FM-02', 0, 'Rawalpindi', 'Peshawar',   '09:30', 120,  '11:30', 0, 1200, 'Executive'],
    ['FM-03', 0, 'Rawalpindi', 'Peshawar',   '14:00', 115,  '15:55', 0, 1500, 'Executive Plus'],
    ['FM-04', 5, 'Rawalpindi', 'Peshawar',   '18:30', 120,  '20:30', 0, 950,  'Standard'],
    ['FM-05', 1, 'Lahore',     'Karachi',    '08:00', 960,  '00:00', 1, 5800, 'Standard'],
    ['FM-06', 1, 'Lahore',     'Karachi',    '12:00', 900,  '03:00', 1, 6450, 'Executive'],
    ['FM-07', 1, 'Lahore',     'Karachi',    '16:30', 870,  '07:00', 1, 7200, 'Executive Plus'],
    ['FM-08', 1, 'Lahore',     'Karachi',    '21:00', 900,  '12:00', 1, 6200, 'Executive'],
    ['FM-09', 0, 'Rawalpindi', 'Lahore',     '07:00', 270,  '11:30', 0, 1750, 'Standard'],
    ['FM-10', 7, 'Rawalpindi', 'Lahore',     '11:00', 260,  '15:20', 0, 2100, 'Executive'],
    ['FM-11', 0, 'Rawalpindi', 'Lahore',     '15:30', 250,  '19:40', 0, 2600, 'Executive Plus'],
    ['FM-12', 0, 'Rawalpindi', 'Lahore',     '19:00', 270,  '23:30', 0, 1800, 'Standard'],
    ['FM-13', 0, 'Rawalpindi', 'Lahore',     '23:00', 270,  '03:30', 1, 2000, 'Executive'],
    ['FM-14', 2, 'Multan',     'Faisalabad', '06:00', 180,  '09:00', 0, 1100, 'Standard'],
    ['FM-15', 2, 'Multan',     'Faisalabad', '13:30', 170,  '16:20', 0, 1400, 'Executive'],
    ['FM-16', 1, 'Lahore',     'Faisalabad', '07:00', 135,  '09:15', 0, 1030, 'Standard'],
    ['FM-17', 1, 'Peshawar',   'Lahore',     '20:30', 480,  '04:30', 1, 3000, 'Executive'],
    ['FM-18', 2, 'Murree',     'Lahore',     '23:45', 360,  '05:45', 1, 2500, 'Executive Plus'],
    ['FM-19', 3, 'Karachi',    'Rawalpindi', '09:00', 1260, '06:00', 1, 6600, 'Executive'],
    ['FM-20', 4, 'Rawalpindi', 'Multan',     '22:00', 480,  '06:00', 1, 2620, 'Executive'],
    ['FM-21', 6, 'Rawalpindi', 'Sialkot',     '19:00', 480,  '23:00', 0, 3000, 'Executive Plus'],
];

$conn->beginTransaction();
try {
    // 4. Users
    $stmt = $conn->prepare('INSERT INTO users (username, password_hash) VALUES (:u, :p)');
    $users = [
        'alice' => 'alice123',
        'bob'   => 'bob123',
        'carol' => 'carol123',
        'dave'  => 'dave123',
        'erin'  => 'erin123',
        'frank' => 'frank123',
        'grace' => 'grace123',
    ];
    foreach ($users as $u => $pw) {
        $stmt->execute([':u' => $u, ':p' => password_hash($pw, PASSWORD_DEFAULT)]);
    }

    // 5. Trips
    $stmt = $conn->prepare(
        'INSERT INTO trips (code, trip_date, origin, destination, departure, duration_min, arrival, next_day, fare, bus_type)
         VALUES (:code, :d, :o, :dest, :dep, :dur, :arr, :nd, :fare, :type)'
    );
    foreach ($trips as [$code, $offset, $o, $dest, $dep, $dur, $arr, $nd, $fare, $type]) {
        $stmt->execute([
            ':code' => $code,
            ':d'    => date('Y-m-d', strtotime("+$offset days")),
            ':o'    => $o,
            ':dest' => $dest,
            ':dep'  => $dep,
            ':dur'  => $dur,
            ':arr'  => $arr,
            ':nd'   => $nd,
            ':fare' => $fare,
            ':type' => $type,
        ]);
    }
    $conn->commit();
} catch (Throwable $e) {
    $conn->rollBack();
    fwrite(STDERR, 'Seed failed: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}

echo 'Users: ' . $conn->query('SELECT COUNT(*) FROM users')->fetchColumn() . PHP_EOL;
echo 'Trips: ' . $conn->query('SELECT COUNT(*) FROM trips')->fetchColumn() . PHP_EOL;