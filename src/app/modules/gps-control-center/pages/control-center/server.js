#!/usr/bin/env node
/**
 * DEPRECATED: This file is a stub. All JT1078 video server logic lives in the GPS module.
 *
 * Run the single canonical server:
 *   node src/app/modules/gps/server.js
 *
 * Or from repo root:
 *   node src/app/modules/gps/server.js
 *
 * Do not add new features here. Update src/app/modules/gps/server.js only.
 */
const path = require('path');
const gpsServerPath = path.resolve(__dirname, '..', '..', '..', '..', 'gps', 'server.js');
console.warn('[control-center/server.js] Delegating to GPS module server:', gpsServerPath);
require(gpsServerPath);
