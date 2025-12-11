import json
import sys
import traceback

from pdf_ops import (
    merge_pdfs,
    split_pdf,
    pdf_to_images,
    images_to_pdf,
    extract_text,
)


def handle_command(message: dict) -> dict:
    """Dispatch incoming JSON command and return a JSON-serializable result."""
    command = message.get("command")

    if command == "ping":
        return {"status": "ok", "echo": "pong"}

    if command == "merge":
        return merge_pdfs(message)

    if command == "split":
        return split_pdf(message)

    if command == "pdf_to_images":
        return pdf_to_images(message)

    if command == "images_to_pdf":
        return images_to_pdf(message)

    if command == "extract_text":
        return extract_text(message)

    if command == "debug_list_dir":
        # Development-only helper to inspect what paths the engine can see.
        import os

        path = message.get("path") or "."
        path = str(path)

        try:
            entries = os.listdir(path)
        except OSError as exc:
            return {
                "status": "error",
                "error": f"Failed to listdir: {exc}",
                "path": path,
            }

        # Join with base path to get absolute-like paths
        full_paths = [os.path.join(path, name) for name in entries]
        return {
            "status": "ok",
            "operation": "debug_list_dir",
            "path": path,
            "entries": entries,
            "full_paths": full_paths,
        }

    return {"status": "error", "error": f"Unknown command: {command}"}


def main() -> None:
    """Read JSON lines from stdin, write JSON result to stdout per line."""
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue

        try:
            message = json.loads(line)
        except json.JSONDecodeError as e:
            error_resp = {"status": "error", "error": f"Invalid JSON: {e}"}
            print(json.dumps(error_resp), flush=True)
            continue

        try:
            result = handle_command(message)
        except Exception:
            traceback.print_exc(file=sys.stderr)
            error_resp = {
                "status": "error",
                "error": "Internal exception in engine",
            }
            print(json.dumps(error_resp), flush=True)
            continue

        print(json.dumps(result, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
