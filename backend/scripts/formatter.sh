echo "Running isort..."
uv run isort .
echo "Done"

echo "Running black..."
uv run black .
echo "Done"
