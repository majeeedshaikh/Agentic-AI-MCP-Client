#!/bin/bash
set -e

# Debug logging
echo "Starting GIKI Chatbot MCP wrapper..." >&2

# Change to GIKI Chatbot Redit directory
cd "/Users/abdulmajeed/Downloads/Giki Chatbot Redit"

# Debug: check if Node.js is available
echo "Node.js version: $(node --version)" >&2
echo "NPM version: $(npm --version)" >&2

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..." >&2
    npm install
fi

# Run the Node.js GIKI Chatbot MCP server
echo "Starting Node.js GIKI Chatbot MCP server..." >&2
exec node giki_mcp_server.js