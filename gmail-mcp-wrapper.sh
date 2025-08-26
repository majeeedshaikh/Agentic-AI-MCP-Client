#!/bin/bash
set -e

# Debug logging
echo "Starting Gmail MCP wrapper..." >&2

# Change to Gmail directory
cd /Users/abdulmajeed/Downloads/Gmail

# Debug: check if Node.js is available
echo "Node.js version: $(node --version)" >&2
echo "NPM version: $(npm --version)" >&2

# Run the Node.js Gmail MCP server
echo "Starting Node.js Gmail MCP server..." >&2
exec node gmail_server.js
