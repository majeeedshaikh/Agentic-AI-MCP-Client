#!/bin/bash
set -e

# Debug logging
echo "Starting Attendance MCP wrapper (Node.js version)..." >&2

# Change to Attendance directory
cd /Users/abdulmajeed/Downloads/Attendance

# Debug: check if Node.js is available
echo "Node.js version: $(node --version)" >&2
echo "NPM version: $(npm --version)" >&2

# Run the Node.js Attendance MCP server
echo "Starting Node.js Attendance MCP server..." >&2
exec node attendance_server.js
