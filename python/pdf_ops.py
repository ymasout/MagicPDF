from __future__ import annotations

from typing import Any, Dict, List, Tuple

from PyPDF2 import PdfMerger, PdfReader, PdfWriter
import fitz  # PyMuPDF
import img2pdf


def merge_pdfs(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Merge multiple PDF files into a single output PDF using PyPDF2.

    Expected payload example (from Electron/renderer):

        {
            "command": "merge",
            "input_files": ["E:/tmp/a.pdf", "E:/tmp/b.pdf"],
            "output_file": "E:/tmp/merged.pdf"
        }
    """

    input_files: List[str] = list(map(str, payload.get("input_files", [])))
    output_file = payload.get("output_file")

    if not input_files:
        return {
            "status": "error",
            "error": "No input_files provided for merge operation",
        }

    if not output_file:
        return {
            "status": "error",
            "error": "No output_file provided for merge operation",
        }

    # Validate that all input files exist on disk (helps debug encoding/path issues)
    import os

    missing = [p for p in input_files if not os.path.exists(p)]
    if missing:
        return {
            "status": "error",
            "error": "Some input_files do not exist on disk",
            "missing_files": missing,
        }

    merger = PdfMerger()

    try:
        for path in input_files:
            merger.append(path)

        merger.write(output_file)
    except Exception as exc:  # pragma: no cover - defensive
        return {
            "status": "error",
            "error": f"Failed to merge PDFs: {exc}",
        }
    finally:
        merger.close()

    return {
        "status": "ok",
        "operation": "merge",
        "input_files": input_files,
        "output_file": str(output_file),
    }


def split_pdf(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Split a PDF into multiple PDFs.

    Expected payload example:

        {
            "command": "split",
            "input_file": "E:/tmp/source.pdf",
            "output_dir": "E:/tmp/output",  # optional, defaults to input dir
            "ranges": ["1-3", "4", "5-7"]  # optional, 1-based inclusive
        }

    If no ranges are provided, the PDF will be split into one file per page.
    """

    input_file = payload.get("input_file")
    if not input_file:
        return {"status": "error", "error": "No input_file provided for split operation"}

    output_dir = payload.get("output_dir")

    # Fallback: use input file directory if output_dir not provided
    import os

    input_file = str(input_file)

    # Early check: file must exist (gives clearer error than PdfReader traceback)
    if not os.path.exists(input_file):
        return {
            "status": "error",
            "error": "input_file does not exist on disk",
            "input_file": input_file,
        }
    if not output_dir:
        output_dir = os.path.dirname(input_file) or "."
    else:
        output_dir = str(output_dir)

    try:
        os.makedirs(output_dir, exist_ok=True)
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to create output_dir: {exc}"}

    reader = PdfReader(input_file)
    num_pages = len(reader.pages)

    ranges = payload.get("ranges") or []

    def parse_range(token: str) -> Tuple[int, int]:
        token = token.strip()
        if "-" in token:
            start_s, end_s = token.split("-", 1)
            start = int(start_s)
            end = int(end_s)
        else:
            start = end = int(token)
        return start, end

    page_ranges: List[Tuple[int, int]] = []

    if ranges:
        # User-provided ranges (1-based, inclusive)
        for token in ranges:
            try:
                start, end = parse_range(str(token))
            except ValueError:
                return {"status": "error", "error": f"Invalid range token: {token!r}"}

            if start < 1 or end < 1 or start > end or end > num_pages:
                return {
                    "status": "error",
                    "error": f"Range out of bounds: {token!r} for PDF with {num_pages} pages",
                }
            page_ranges.append((start, end))
    else:
        # Default: one file per page
        page_ranges = [(i, i) for i in range(1, num_pages + 1)]

    base_name = os.path.splitext(os.path.basename(input_file))[0]
    output_files: List[str] = []

    try:
        for idx, (start, end) in enumerate(page_ranges, start=1):
            writer = PdfWriter()

            for page_num in range(start, end + 1):
                # Convert 1-based page number to 0-based index
                writer.add_page(reader.pages[page_num - 1])

            if ranges:
                suffix = f"_{start}-{end}"
            else:
                suffix = f"_p{start}"

            out_path = os.path.join(output_dir, f"{base_name}{suffix}.pdf")

            with open(out_path, "wb") as f:
                writer.write(f)

            output_files.append(out_path)
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to split PDF: {exc}"}

    return {
        "status": "ok",
        "operation": "split",
        "input_file": input_file,
        "output_dir": output_dir,
        "output_files": output_files,
    }


def pdf_to_images(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Convert each page of a PDF to an image using PyMuPDF.

    Expected payload example:

        {
            "command": "pdf_to_images",
            "input_file": "E:/tmp/source.pdf",
            "output_dir": "E:/tmp/images",  # optional, defaults to input dir + /images
            "format": "png"  # optional, one of "png" / "jpg" (case-insensitive)
        }
    """

    input_file = payload.get("input_file")
    if not input_file:
        return {"status": "error", "error": "No input_file provided for pdf_to_images"}

    import os

    input_file = str(input_file)
    if not os.path.exists(input_file):
        return {
            "status": "error",
            "error": "input_file does not exist on disk",
            "input_file": input_file,
        }

    base_dir = os.path.dirname(input_file) or "."
    base_name = os.path.splitext(os.path.basename(input_file))[0]

    output_dir = payload.get("output_dir")
    if output_dir:
        output_dir = str(output_dir)
    else:
        # 默认放在同目录下的 images 子目录
        output_dir = os.path.join(base_dir, f"{base_name}_images")

    img_format = str(payload.get("format") or "png").lower()
    if img_format not in {"png", "jpg", "jpeg"}:
        img_format = "png"
    # 统一扩展名
    ext = "jpg" if img_format in {"jpg", "jpeg"} else "png"

    try:
        os.makedirs(output_dir, exist_ok=True)
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to create output_dir: {exc}"}

    images: List[str] = []

    try:
        doc = fitz.open(input_file)
        for page_index in range(len(doc)):
            page = doc.load_page(page_index)
            pix = page.get_pixmap()

            out_path = os.path.join(output_dir, f"{base_name}_p{page_index + 1}.{ext}")
            pix.save(out_path)
            images.append(out_path)
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to convert PDF to images: {exc}"}
    finally:
        try:
            doc.close()  # type: ignore[name-defined]
        except Exception:
            pass

    return {
        "status": "ok",
        "operation": "pdf_to_images",
        "input_file": input_file,
        "output_dir": output_dir,
        "images": images,
    }


def images_to_pdf(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Convert multiple images into a single PDF using img2pdf.

    Expected payload example:

        {
            "command": "images_to_pdf",
            "input_files": ["E:/tmp/page1.png", "E:/tmp/page2.png"],
            "output_file": "E:/tmp/combined.pdf"  # optional
        }
    """

    input_files: List[str] = list(map(str, payload.get("input_files", [])))
    if not input_files:
        return {"status": "error", "error": "No input_files provided for images_to_pdf"}

    import os

    # Validate that all image files exist
    missing = [p for p in input_files if not os.path.exists(p)]
    if missing:
        return {
            "status": "error",
            "error": "Some input image files do not exist on disk",
            "missing_files": missing,
        }

    output_file = payload.get("output_file")
    if not output_file:
        first = input_files[0]
        base_dir = os.path.dirname(first) or "."
        output_file = os.path.join(base_dir, "combined.pdf")
    else:
        output_file = str(output_file)

    try:
        with open(output_file, "wb") as f:
            f.write(img2pdf.convert(input_files))
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to convert images to PDF: {exc}"}

    return {
        "status": "ok",
        "operation": "images_to_pdf",
        "input_files": input_files,
        "output_file": output_file,
    }


def extract_text(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Extract plain text from a PDF using PyMuPDF and return it in the result.

    Expected payload example:

        {
            "command": "extract_text",
            "input_file": "E:/tmp/source.pdf"
        }

    The extracted text is returned in the "text" field of the JSON response.
    """

    input_file = payload.get("input_file")
    if not input_file:
        return {"status": "error", "error": "No input_file provided for extract_text"}

    import os

    input_file = str(input_file)
    if not os.path.exists(input_file):
        return {
            "status": "error",
            "error": "input_file does not exist on disk",
            "input_file": input_file,
        }

    save_to_file = bool(payload.get("save_to_file"))
    output_file: str | None = None
    if save_to_file:
        # If caller wants to save as .txt, use optional output_file or default to same dir/name
        raw_output = payload.get("output_file")
        if raw_output:
            output_file = str(raw_output)
        else:
            base_dir = os.path.dirname(input_file) or "."
            base_name = os.path.splitext(os.path.basename(input_file))[0]
            output_file = os.path.join(base_dir, f"{base_name}.txt")

    try:
        doc = fitz.open(input_file)
        texts: List[str] = []
        for page_index in range(len(doc)):
            page = doc.load_page(page_index)
            texts.append(page.get_text())
    except Exception as exc:  # pragma: no cover - defensive
        return {"status": "error", "error": f"Failed to extract text from PDF: {exc}"}
    finally:
        try:
            doc.close()  # type: ignore[name-defined]
        except Exception:
            pass

    full_text = "\n\n".join(texts)

    if save_to_file and output_file is not None:
        try:
            with open(output_file, "w", encoding="utf-8") as f:
                f.write(full_text)
        except Exception as exc:  # pragma: no cover - defensive
            return {"status": "error", "error": f"Failed to write text file: {exc}"}

    result: Dict[str, Any] = {
        "status": "ok",
        "operation": "extract_text",
        "input_file": input_file,
        "text": full_text,
        "pages": texts,
    }
    if output_file is not None:
        result["output_file"] = output_file

    return result
