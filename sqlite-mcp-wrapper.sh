#!/bin/bash
set -e
echo "Starting SQLite MCP wrapper..." >&2
cd /Users/abdulmajeed/Downloads/sqlite-mcp
echo "Node.js version: $(node --version)" >&2
echo "NPM version: $(npm --version)" >&2
echo "Starting Node.js SQLite MCP server..." >&2
exec node sqlite_server.js
