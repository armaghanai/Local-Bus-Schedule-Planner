<?php
require __DIR__ . '/../src/bootstrap.php';
require_login();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="<?= e($_SESSION['csrf']) ?>">
    <title>Faisal Movers Bus Planner</title>
    <link rel="stylesheet" href="style.css">
    <link rel="icon" href="img/bus.png">
</head>
<body>

    <header>
        <div class="header-top">
            <div class="brand">
                <h2>Faisal Movers Bus Planner</h2>
                <p>Find the right Faisal Movers bus for your trip.</p>
            </div>

            <form class="user-box" method="post" action="logout.php">
                <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
                <span class="user-name">Logged in as <strong><?= e($_SESSION['username']) ?></strong></span>
                <button type="submit" class="btn-logout">Log out</button>
            </form>
        </div>

    <nav aria-label="Main navigation">
        <a href="#plan">Plan a Trip</a>
        <a href="#bookings">My Bookings <span id="navBookingCount" class="nav-count" hidden>0</span></a>
        <a href="#timetable">All Timetables</a>
        <a href="#about">About</a>
    </nav>
</header>

    <main>

        <section id="intro">
            <h2>Welcome</h2>
            <p>See which Faisal Movers buses run between your cities, with departure times, arrival times and fares.
               <a href="#plan">Plan your trip now.</a>
            </p>
            <div class="moving-bus">
                <div class = "convoy">
                    <img src="img/bus.png" alt="Bus 1" class="bus1">
                    <img src="img/bus.png" alt="Bus 2" class="bus2">
                    <img src="img/bus.png" alt="Bus 3" class="bus3">
                </div>
            </div>
        </section>

        <section id="plan">
            <h2>Plan a Trip</h2>
            <form id="planForm">
                <fieldset>
                    <legend>Trip details</legend>

                    <label for="origin">From</label>
                    <select id="origin" name="origin" placeholder = "select" required>
                    </select>

                    <label for="destination">To</label>
                    <select id="destination" name="destination" required>
                        <!-- options added by JavaScript -->
                    </select>

                    <label for="date">Date</label>
                    <input type="date" id = "date" name ="date">

                    <label for="departureTime">Leave after</label>
                    <input type="time" id="departureTime" name="departureTime">

                    <label for="fare">Maximum fare (Rs)</label>
                    <input type="number" id="fare" name="fare" min="0" placeholder="e.g. 3000">

                    <label for="busType">Bus type</label>
                    <select id="busType" name="busType">
                        <option value="">Any</option>
                        <option value="Standard">Standard</option>
                        <option value="Executive">Executive</option>
                        <option value="Executive Plus">Executive Plus</option>
                    </select>
                </fieldset>

                <div id="formMessage" role="alert"></div>

                <button type="submit">Search</button>
                <button type="reset" id="resetBtn">Reset</button>
            </form>
        </section>

        <section id="results">
            <h2>Results</h2>

            <label for="sortBy">Sort by</label>
            <select id="sortBy" name="sortBy">
                <option value="departure">Earliest departure</option>
                <option value="fare">Lowest fare</option>
                <option value="duration">Shortest trip</option>
            </select>
            
            <p id="resultsSummary" aria-live="polite">Choose a trip above to see buses.</p>

            <!-- Booking feedback (limit warning, confirmation) is written here by JavaScript -->
            <div id="bookingMessage" class="notice" role="status"></div>
            
            <!-- Route network map: displays initially, disappears when results appear, reappears on reset -->
            <div id="mapContainer" class="map-container">
                <img src="img/map.jpeg" alt="Bus Route Network Map" id="resultsMap" class="results-map">
                <p class="map-caption">Route network overview. Select your cities and click <strong>Search</strong> to view schedules.</p>
            </div>

            <div id="resultsList">
                <!-- bus cards added by JavaScript -->
            </div>
        </section>

        <section id="bookings">
            <h2>My Bookings</h2>
            <p id="bookingsSummary" aria-live="polite">No bookings yet.</p>
            <p class="bookings-note">You can save up to 5 bookings. A booking is removed automatically once its bus has departed.</p>

            <div id="bookingsMessage" class="notice" role="status"></div>

            <div id="bookingsList">
                <!-- booking cards added by JavaScript -->
            </div>
        </section>

        <section id="timetable">
            <h2>All Timetables</h2>
            <label for="tableFilter">Filter by city</label>
            <input type="search" id="tableFilter" placeholder="e.g. Lahore">

            <div class="table-wrap">
                <table>
                    <caption>All Faisal Movers trips</caption>
                    <thead>
                        <tr>
                            <th scope="col">From</th>
                            <th scope="col">To</th>
                            <th scope="col">Date</th>
                            <th scope="col">Departs</th>
                            <th scope="col">Arrives</th>
                            <th scope="col">Fare (Rs)</th>
                            <th scope="col">Type</th>
                        </tr>
                    </thead>
                    <tbody id="timetableBody">
                        <!-- rows added by JavaScript -->
                    </tbody>
                </table>
            </div>
        </section>

        <section id="about">
            <h2>About</h2>
            <p>This planner is for students and travellers who need a quick way to check bus times and fares.
               The timetable updates daily and the data is sample data based on public timetables.</p>
        </section>

    </main>

    <footer>
        <p><strong>Disclaimer:</strong> This is an independent student project for educational purposes. It is not affiliated with, endorsed by, or connected to Faisal Movers in any way. "Faisal Movers" is used only to name the sample timetable data.</p>
        <p>All times and fares are sample data and may not be accurate. Check the official Faisal Movers website or terminal for live schedules and bookings.</p>
        <p>Created by Armaghan Mahmood Shams</p>
    </footer>

    <script src="script.js"></script>
</body>
</html>