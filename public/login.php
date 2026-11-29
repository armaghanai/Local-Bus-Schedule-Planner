<?php
require __DIR__ . '/../src/bootstrap.php';

// Already logged in? Go to the app.
if (!empty($_SESSION['user_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();

    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if ($username === '' || $password === '') {
        $error = 'Please enter your username and password.';
    } else {
        $stmt = $conn->prepare('SELECT id, username, password_hash FROM users WHERE username = :u');
        $stmt->execute([':u' => $username]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);                       // prevent session fixation
            $_SESSION['user_id']  = (int) $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['csrf']     = bin2hex(random_bytes(32)); // fresh token after login
            header('Location: index.php');
            exit;
        }
        $error = 'Invalid username or password.';              // same message for both cases
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login | Faisal Movers Bus Planner</title>
    <link rel="stylesheet" href="style.css">
    <link rel="icon" href="img/bus.png">
    <style>
        /* Map background with a dark overlay so the card stays readable */
        body.login-page {
            min-height: 100vh;
            background:
                linear-gradient(rgba(27, 31, 59, 0.55), rgba(27, 31, 59, 0.55)),
                url('img/map.jpeg') center / cover no-repeat fixed;
        }
        body.login-page main { padding-bottom: 110px; }

        /* Road along the bottom, reusing the .moving-bus / .convoy animation */
        .login-road {
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            margin: 0;
            height: 70px;
            background: rgba(27, 31, 59, 0.85);
            border-top: 3px solid #ff6b4a;
            border-bottom: none;
            z-index: 5;
        }
        .login-road .convoy { bottom: 6px; }
    </style>
</head>
<body class="login-page">
    <header>
        <h1>Faisal Movers Bus Planner</h1>
        <p>Log in to plan trips and manage your bookings.</p>
    </header>

    <main style="grid-template-columns: 1fr; max-width: 420px; opacity: 0.8">
        <section>
            <h2>Login</h2>

            <?php if ($error !== ''): ?>
                <div id="formMessage" role="alert"><?= e($error) ?></div>
            <?php endif; ?>

            <form method="post" action="login.php">
                <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">

                <label for="username">Username</label>
                <input type="text" id="username" name="username" placeholder = "test" required maxlength="50"
                       value="<?= e($_POST['username'] ?? '') ?>">

                <label for="password">Password</label>
                <input type="password" id="password" name="password" placeholder = "test123" required>

                <p><button type="submit">Log in</button></p>
                <p>Use placeholder values to test</p>
            </form>
        </section>
    </main>

    <div class="moving-bus login-road" aria-hidden="true">
        <div class="convoy">
            <img src="img/bus.png" alt="" class="bus1">
            <img src="img/bus.png" alt="" class="bus2">
            <img src="img/bus.png" alt="" class="bus3">
        </div>
    </div>
</body>
</html>