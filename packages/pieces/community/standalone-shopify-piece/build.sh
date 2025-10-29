#!/bin/bash

# Build script for standalone Shopify piece

echo "Building standalone Shopify piece..."

# Clean previous build
echo "Cleaning previous build..."
npm run clean

# Install dependencies
echo "Installing dependencies..."
npm install

# Build the piece
echo "Building TypeScript..."
npm run build

echo "Build completed successfully!"
echo "The built piece is available in the 'dist' directory."
