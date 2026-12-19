# Saudi place lookup
The directory in places.js is distributed separately under GPL-2.0 (see LICENSE). Derived from homaily/Saudi-Arabia-Regions-Cities-and-Districts, revision 63fb90f701f855e4afa30d7f4bbf9b18ebff2055, cities.json and regions.json (Saudi National Address). Arabic display names, optional original aliases, rounded coordinates and administrative flags added in December 2026. Governorate names checked against the Saudi National Center for Archives and Records region lists.

Rows contain place ID, region ID, name, latitude, longitude, optional administrative level (2 regional seat, 1 governorate), optional alias. Negative IDs add Wadi al-Far' (Ministry of Municipalities and Housing) and a representative point for Al-Bayda (Dahiyat al-Malik Fahd, © OpenStreetMap contributors, node 13694648347 via Mapcarta, ODbL 1.0). Points are approximate labels, not boundaries. No location is inferred from IP.

The separate declination grid in locations.js uses the NOAA/BGS World Magnetic Model WMM2025, evaluated at mean sea level using pygeomag for epochs 2025.0 and 2030.0.
