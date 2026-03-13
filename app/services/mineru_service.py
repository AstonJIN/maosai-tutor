import os
import logging
from typing import Optional, Dict, Any
from pathlib import Path
import tempfile
import json

try:
    from magic_pdf.pipe.UNIPipe import UNIPipe
    from magic_pdf.pipe.OCRPipe import OCRPipe
    from magic_pdf.rw.DiskReaderWriter import DiskReaderWriter
    MINERU_AVAILABLE = True
except ImportError:
    MINERU_AVAILABLE = False

logger = logging.getLogger(__name__)


class MinerUService:
    """MinerU OCR Service for document and image processing"""

    _instance = None
    _api_key: Optional[str] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(MinerUService, cls).__new__(cls)
        return cls._instance

    def set_api_key(self, api_key: str):
        """Set the API key for MinerU service"""
        self._api_key = api_key
        logger.info("MinerU API key configured")

    def get_api_key(self) -> Optional[str]:
        """Get the current API key"""
        return self._api_key

    def is_configured(self) -> bool:
        """Check if API key is configured"""
        return self._api_key is not None and len(self._api_key) > 0

    def process_image(self, image_path: str) -> str:
        """
        Process an image and extract text using MinerU OCR.

        Args:
            image_path: Path to the image file

        Returns:
            Extracted text in Markdown format
        """
        if not MINERU_AVAILABLE:
            return "Error: MinerU is not installed. Please run `pip install magic-pdf[full]`."

        if not self.is_configured():
            return "Error: MinerU API key not configured. Please set your API key in settings."

        try:
            # Create temporary directory for output
            with tempfile.TemporaryDirectory() as temp_dir:
                temp_path = Path(temp_dir)

                # Initialize DiskReaderWriter
                image_dir = str(Path(image_path).parent)
                reader_writer = DiskReaderWriter(image_dir)

                # Read image bytes
                image_bytes = reader_writer.read(Path(image_path).name, DiskReaderWriter.MODE_BIN)

                # Initialize OCR pipeline
                pipe = OCRPipe(
                    pdf_bytes=image_bytes,
                    model_list=[],
                    image_writer=reader_writer,
                    is_debug=False
                )

                # Execute OCR
                pipe.pipe_classify()
                pipe.pipe_analyze()
                pipe.pipe_parse()

                # Get content list
                content_list = pipe.pipe_mk_uni_format(
                    str(temp_path),
                    drop_mode="none"
                )

                # Extract markdown content
                markdown_text = self._extract_markdown(content_list)

                if not markdown_text or markdown_text.strip() == "":
                    return "未通过图像识别到任何文字内容。"

                return markdown_text

        except Exception as e:
            logger.error(f"MinerU OCR processing error: {e}", exc_info=True)
            return f"识别过程中发生错误: {str(e)}"

    def _extract_markdown(self, content_list: list) -> str:
        """
        Extract markdown text from MinerU content list.

        Args:
            content_list: List of content blocks from MinerU

        Returns:
            Formatted markdown text
        """
        if not content_list:
            return ""

        markdown_parts = []

        for item in content_list:
            if isinstance(item, dict):
                # Extract text content
                if 'text' in item:
                    markdown_parts.append(item['text'])
                elif 'content' in item:
                    markdown_parts.append(item['content'])

                # Handle nested structures
                if 'blocks' in item:
                    for block in item['blocks']:
                        if isinstance(block, dict) and 'text' in block:
                            markdown_parts.append(block['text'])
            elif isinstance(item, str):
                markdown_parts.append(item)

        # Join with double newlines for better readability
        return "\n\n".join(filter(None, markdown_parts))


# Singleton instance access
def get_mineru_service() -> MinerUService:
    """Get the singleton MinerU service instance"""
    return MinerUService()
