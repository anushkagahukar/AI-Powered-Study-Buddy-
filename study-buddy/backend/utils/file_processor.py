"""
File text extraction utility for PDF, DOCX, TXT
"""
import io
import PyPDF2
import docx


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF file bytes"""
    try:
        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        raise ValueError(f"Error reading PDF: {str(e)}")


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX file bytes"""
    try:
        doc = docx.Document(io.BytesIO(file_bytes))
        paragraphs = [para.text for para in doc.paragraphs if para.text.strip()]
        return "\n".join(paragraphs)
    except Exception as e:
        raise ValueError(f"Error reading DOCX: {str(e)}")


def extract_text_from_txt(file_bytes: bytes) -> str:
    """Extract text from TXT file bytes"""
    try:
        return file_bytes.decode('utf-8', errors='replace').strip()
    except Exception as e:
        raise ValueError(f"Error reading TXT: {str(e)}")


def extract_text(file_bytes: bytes, filename: str) -> tuple:
    """Auto-detect file type and extract text"""
    filename_lower = filename.lower()
    if filename_lower.endswith('.pdf'):
        return extract_text_from_pdf(file_bytes), 'pdf'
    elif filename_lower.endswith('.docx'):
        return extract_text_from_docx(file_bytes), 'docx'
    elif filename_lower.endswith('.txt'):
        return extract_text_from_txt(file_bytes), 'txt'
    else:
        raise ValueError("Unsupported file type. Use PDF, DOCX, or TXT.")
