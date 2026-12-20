# The North Atlantic sky on 15 April 1912

The film, onboard walk and exterior camera share [one star field](../src/walk/nightSky.js). It is drawn with the rest of the scene in WebGL, including the ocean reflection pass. The sky is visible only in the night preset. A seek uses the simulation's absolute seconds, so an hour skipped between shots advances the stars by an hour. Outside the sinking run the watch advances with the propulsion clock.

## Clock, position and bearing

The [ship-time reconstruction](https://www.encyclopedia-titanica.org/memorializing-titanic-real-time.html) puts 23:40 ship time at 02:38 GMT on April 15. The film ends at 05:16 GMT. We use a fixed observer at the reported foundering position, 41 degrees 43.5 minutes north, 49 degrees 57.8 minutes west, 15 m above sea level. The actual collision position and drift are uncertain.

The [estimated approach course](https://www.titanicology.com/Titanica/CollisionPoint.htm) is 266 degrees true. The [British inquiry](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepCollision.php) reports a turn of about two points to port by impact. The camera uses 243.5 degrees true throughout. That is an assumption for the relative bearing of the stars against the hull. The model has no trustworthy later yaw history. The ship's computed list and trim do change, and the sky stays level in the Atlantic frame.

## Light and motion

[Lawrence Beesley](https://www.gutenberg.org/files/6675/6675-h/6675-h.htm) recalls a clear star-filled sky with unusually distinct stars close to the horizon. A PyEphem sample at one-minute intervals gives solar altitudes from -38.67 to -32.16 degrees and lunar altitudes from -50.21 to -29.34 degrees. The night preset disables directional sunlight, including its glint on the ocean and its disc in the underwater view. The diffuse fill, airglow, visibility threshold, star diameters and camera exposure are artistic estimates to retain detail on a display.

The [catalogue builder](../tools/build-night-sky.py) uses [PyEphem apparent coordinates](https://rhodesmill.org/pyephem/radec.html) of date with catalogue proper motion. A sidereal rotation of 39.61 degrees carries the sky through the 158 minutes. Each of the five naked-eye planets has its own position interpolated between endpoints. We apply a near-sea-level refraction approximation and Kasten-Young air mass with 0.16 magnitude extinction per air mass. Temperature tint from B-V and low-altitude reddening are approximate. Stars below the apparent horizon are culled.

The [derived data](../data/evidence/atlantic-sky-1912.json) contain 8,920 stars through magnitude 6.5 plus a low-resolution map of the combined light of fainter catalogue stars through magnitude 8.5. A spherical Gaussian smooths the latter. This is a proxy for diffuse starlight with the selection biases of the catalogue. There is no measured 1912 sky brightness or atmospheric profile.

The star data and diffuse map are adapted from David Nash / Astronexus, [HYG v4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The derived catalogue and map carry the same license.

## Reproduce and check

1. Download [hygdata_v41.csv](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) and install numpy and ephem 4.2.1 in Python. Run `python tools/build-night-sky.py path/to/hygdata_v41.csv`. Restart the development server after regenerating data if it caches the old catalogue.
2. Run `node --test tests/nightSky.test.js`. The Jupiter reference comes from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). Request target 599, observer coord@399, geodetic -49.963333,41.725,0.015, from 1912-Apr-15 02:38 to 05:16 UT in one-minute steps. Use airless azimuth and elevation, quantity 4. [Reference table](../film/jupiter-1912.csv).
3. With the film development server running, `python film/night_watch.py` renders a fixed view looking southeast at 141 degrees true. It measures Jupiter in all 317 decoded frames before drawing labels. The annotation uses the independent JPL table, interpolating at half minutes and applying the camera's refraction. The test fails if the light is missing or its centre is over two pixels away. The 13-second preview runs at 720 times ship speed.

| Ship time | Jupiter azimuth | Geometric elevation |
| --- | ---: | ---: |
| 23:40 | 125.04 | 4.78 |
| 00:59 | 140.10 | 15.67 |
| 02:18 | 157.85 | 23.31 |
