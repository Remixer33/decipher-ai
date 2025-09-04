const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const { extractDataFromText } = require('../services/openaiService');
const router = express.Router();

// Configure multer for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Only accept PDF files
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// POST /api/upload - Handle PDF file uploads
router.post('/', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;
    
    console.log(`📄 File uploaded: ${fileName} (${req.file.size} bytes)`);
    
    // Emit real-time update to client
    req.io.emit('upload-progress', {
      status: 'uploaded',
      message: `File "${fileName}" uploaded successfully`,
      filePath: filePath
    });

    // Process the PDF with real AI analysis
    req.io.emit('upload-progress', {
      status: 'parsing',
      message: 'Parsing PDF content...'
    });
    
    const extractedData = await processPDFWithAI(fileName, filePath, req.io);
    
    // Emit processing complete
    req.io.emit('upload-progress', {
      status: 'processed',
      message: 'AI analysis complete',
      data: extractedData
    });

    res.json({
      success: true,
      message: 'File uploaded and analyzed successfully',
      file: {
        originalName: fileName,
        size: req.file.size,
        path: filePath
      },
      extractedData: extractedData
    });

  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up file if processing fails
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ error: error.message });
  }
});

// GET /api/upload/status/:filename - Get processing status
router.get('/status/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, '../uploads', filename);
  
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    res.json({
      exists: true,
      size: stats.size,
      uploadedAt: stats.mtime
    });
  } else {
    res.json({ exists: false });
  }
});

// DELETE /api/upload/:filename - Clean up uploaded files
router.delete('/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads', filename);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true, message: 'File deleted successfully' });
    } else {
      res.status(404).json({ error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Process PDF with real AI analysis
async function processPDFWithAI(fileName, filePath, io) {
  console.log(`📄 Processing PDF with AI: ${fileName}`);
  
  try {
    // Read and parse PDF file
    io.emit('upload-progress', {
      status: 'reading',
      message: 'Reading PDF file...'
    });
    
    const pdfBuffer = fs.readFileSync(filePath);
    const pdfData = await pdf(pdfBuffer);
    
    // Log details about the extracted text
    const textPreview = pdfData.text.substring(0, 500) + '...';
    console.log(`📖 Extracted ${pdfData.text.length} characters from PDF`);
    console.log(`📓 Text preview: ${textPreview}`);
    
    // Check if we got meaningful text
    if (pdfData.text.length < 100) {
      throw new Error('PDF appears to contain very little text. It may be an image-based PDF or corrupted.');
    }
    
    // Use OpenAI to extract structured data
    io.emit('upload-progress', {
      status: 'analyzing',
      message: 'AI analyzing document content...'
    });
    
    const extractedData = await extractDataFromText(pdfData.text, fileName);
    
    // Add calculated fields
    if (extractedData.askingPrice && extractedData.numberOfUnits) {
      extractedData.pricePerUnit = Math.round(extractedData.askingPrice / extractedData.numberOfUnits);
    }
    
    if (extractedData.askingPrice && extractedData.buildingSizeSF) {
      extractedData.pricePerSF = Math.round(extractedData.askingPrice / extractedData.buildingSizeSF);
    }
    
    console.log('✅ AI analysis complete:', extractedData.dataQuality);
    
    return extractedData;
    
  } catch (error) {
    console.error('PDF processing error:', error);
    
    // Return error with some fallback info
    return {
      error: 'Failed to process PDF',
      message: error.message,
      fileName: fileName,
      processedAt: new Date().toISOString(),
      dataQuality: {
        confidence: 0,
        hasActualFinancials: false,
        isProforma: false,
        extractedFrom: 'Error during processing'
      }
    };
  }
}

module.exports = router;
