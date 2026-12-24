
# PramaanSearch
### Multilingual AI-Powered Document Intelligence & Evidence Retrieval

PramaanSearch is an AI-powered document intelligence platform that helps users upload PDF documents, ask questions in natural language, retrieve relevant information, and verify AI-generated answers using supporting evidence from the original documents.

Instead of simply generating answers, PramaanSearch focuses on evidence-backed retrieval, source citations, and document transparency.

---

## 1. Problem Statement

Large collections of PDF documents contain valuable information, but finding specific answers manually is time-consuming.

Traditional keyword-based search systems often struggle with:
- Understanding natural-language questions.
- Retrieving information based on meaning rather than exact keywords.
- Supporting multilingual queries.
- Connecting generated answers to their original sources.
- Distinguishing between available evidence and missing information.

PramaanSearch addresses these challenges through semantic search, hybrid retrieval, multilingual AI question answering, and evidence-based responses.

---

## 2. Key Features

### Document Management
- Upload PDF documents.
- Extract text from PDF files.
- Process documents page by page.
- Split extracted content into smaller searchable chunks.
- Store document metadata and extracted content in MongoDB.
- Store original PDF files using MongoDB GridFS.
- View uploaded documents in the dashboard.

### AI-Powered Document Search
- Natural-language document search.
- Semantic search using Gemini embeddings.
- Keyword-based document retrieval.
- Hybrid retrieval combining semantic and keyword search.
- Reciprocal Rank Fusion (RRF) for combining retrieval results.

### Multilingual AI Assistant
Supports questions in:
- English
- Hindi
- Gujarati

Users can ask questions about uploaded documents and receive answers based on retrieved document evidence.

### Evidence-Based Answers

PramaanSearch uses three answer reliability indicators:

Evidence-supported
Information directly supported by retrieved document passages.

AI interpretation
An evidence-grounded interpretation or conclusion, clearly distinguished from directly stated facts.

Not found
Information that cannot be established from the available document evidence.

### Evidence Explorer
- View supporting document passages.
- Identify source document names.
- See page numbers and chunk information.
- Inspect retrieved evidence associated with answers.
- Navigate from answer citations to supporting sources.

### PDF Viewer
- Open original uploaded PDF documents.
- View PDFs inside the application.
- Open PDFs in a separate browser tab.
- Navigate to the page associated with a citation.

---

## 3. Technology Stack

### Frontend
- Next.js 16
- React
- TypeScript
- Tailwind CSS

### Backend
- Next.js App Router
- Next.js API Routes
- Node.js

### Database and Storage
- MongoDB Atlas
- MongoDB GridFS

### Artificial Intelligence
- Google Gemini API
- Gemini embedding model: `gemini-embedding-001`
- 768-dimensional document embeddings
- Semantic retrieval using cosine similarity

### PDF Processing
- `unpdf` for PDF text extraction
- Page-level text processing
- Custom document chunking

### Search and Retrieval
- Keyword-based retrieval
- Semantic vector retrieval
- Hybrid retrieval
- Reciprocal Rank Fusion (RRF)

---

## 4. System Architecture

The application follows a document ingestion and retrieval workflow.

### Document Ingestion

1. User uploads a PDF document.
2. Backend validates the uploaded PDF.
3. PDF text is extracted page by page.
4. Extracted content is divided into smaller chunks.
5. Gemini generates embeddings for document chunks.
6. Document metadata and chunks are stored in MongoDB.
7. Original PDF files are stored in MongoDB GridFS.

### Question Answering

1. User enters a natural-language question.
2. The question is converted into a semantic embedding.
3. Keyword retrieval identifies relevant document chunks.
4. Semantic retrieval identifies meaning-related chunks.
5. Reciprocal Rank Fusion combines the retrieval results.
6. Relevant evidence is passed to the AI answering workflow.
7. Gemini generates an answer grounded in retrieved evidence.
8. The application displays the answer with supporting citations.
9. Users can inspect the evidence and open the original PDF at the cited page.

### Architecture Flow

```text
              USER
                |
                v
       Next.js Application
                |
       +--------+---------+
       |                  |
       v                  v
  PDF Upload         AI Assistant
       |                  |
       v                  v
  PDF Extraction    Question Embedding
       |                  |
       v                  v
  Text Chunking     Hybrid Retrieval
       |             /          \
       v            v            v
  Gemini         Keyword      Semantic
  Embeddings     Search        Search
       |             \          /
       v              \        /
    MongoDB              RRF
       |                  |
       v                  v
   GridFS             Gemini AI
 Original PDF             |
                          v
                   Evidence-Based
                       Answer
                          |
                          v
                  Citations & Sources
                          |
                          v
                    PDF Viewer
```

---

## 5. Project Structure

```text
pramaan-search/
│
├── public/
│
├── src/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   └── backfill-embeddings/
│   │   │   │
│   │   │   ├── ask/
│   │   │   │
│   │   │   ├── db-test/
│   │   │   │
│   │   │   ├── documents/
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── file/
│   │   │   │   │   └── route.ts
│   │   │   │   │
│   │   │   │   ├── extract/
│   │   │   │   └── route.ts
│   │   │   │
│   │   │   └── search/
│   │   │
│   │   ├── dashboard/
│   │   ├── search/
│   │   ├── page.tsx
│   │   └── CurrentYear.tsx
│   │
│   └── lib/
│
├── .env.local
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

---

## 6. Getting Started

### Prerequisites

Install the following:

- Node.js 22 or a compatible supported version.
- npm.
- MongoDB Atlas account.
- Google Gemini API key.

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project:

```bash
cd pramaan-search
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
MONGODB_URI=your_mongodb_connection_string
MONGODB_DATABASE=pramaansearch
GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder values with your own credentials.

Important: Never commit `.env.local` or expose API keys and database credentials publicly.

### Step 4: Start the Development Server

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

### Step 5: Production Build

Run TypeScript validation:

```bash
npx tsc --noEmit
```

Create an optimized production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

---

## 7. Environment Configuration

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DATABASE` | MongoDB database name |
| `GEMINI_API_KEY` | Google Gemini API key |

Keep all credentials private.

---

## 8. Database Design

PramaanSearch uses MongoDB for document metadata and extracted document content.

### Documents Collection

Stores information about uploaded documents, including:

- Document ID
- Original filename
- File size
- Page count
- Extracted text information
- Upload timestamp
- GridFS file reference
- Storage status

### Chunks Collection

Stores searchable document passages, including:

- Document ID
- Page number
- Chunk index
- Extracted text
- Embedding vector
- Embedding model information
- Embedding dimensions

### GridFS Storage

Original PDF files are stored in a GridFS bucket named:

```text
pdfFiles
```

This allows the application to retrieve original PDF documents independently of extracted text and chunks.

---

## 9. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/documents` | Retrieve uploaded document information |
| POST | `/api/documents/extract` | Upload, extract, chunk and process PDFs |
| GET | `/api/documents/[id]` | Retrieve document information |
| DELETE | `/api/documents/[id]` | Delete a document |
| GET | `/api/documents/[id]/file` | Retrieve the original PDF |
| POST | `/api/ask` | Ask questions about uploaded documents |
| GET | `/api/search` | Search document content |
| GET | `/api/db-test` | Test database connectivity |
| POST | `/api/admin/backfill-embeddings` | Generate embeddings for existing chunks |

---

## 10. Search Methodology

PramaanSearch combines traditional keyword retrieval with semantic retrieval.

### Keyword Retrieval

Identifies document passages using question-related keywords and matching terms.

### Semantic Retrieval

Uses Gemini embeddings to identify passages with similar meanings, even when the wording differs.

### Cosine Similarity

Measures the similarity between the question embedding and document chunk embeddings.

### Reciprocal Rank Fusion

Combines the rankings from keyword and semantic retrieval.

The application uses Reciprocal Rank Fusion to improve the ranking of relevant document passages before generating an answer.

This hybrid approach helps retrieve information using both exact terms and contextual meaning.

---

## 11. Current Limitations and Future Improvements

The following improvements are planned:

- OCR support for scanned and image-only PDFs.
- Highlighting exact cited text inside original PDFs.
- Improved retrieval relevance and ranking.
- Advanced evidence inspection.
- Improved document lifecycle and storage cleanup.
- Authentication and document ownership management.
- Additional document formats and processing capabilities.

These are planned enhancements and should not be considered implemented features.

---

## 12. Security Considerations

- API keys should be stored in environment variables.
- Database credentials should never be committed to GitHub.
- Uploaded files are validated before processing.
- File size and page-count limits are applied.
- Production deployment should include authentication, authorization, upload protections and appropriate API access controls.

Note: The current project is a hackathon prototype. Production deployment requires additional security and access-control measures.

---

## 13. Hackathon Project Goals

PramaanSearch aims to demonstrate how AI can transform static documents into searchable, accessible and verifiable knowledge.

The project focuses on:

- Intelligent document understanding.
- Multilingual information retrieval.
- Semantic search.
- Evidence-grounded AI responses.
- Transparent source citations.
- Easy verification using original documents.

---

## 14. Conclusion

PramaanSearch brings together document processing, semantic retrieval, multilingual AI and evidence-based question answering into one platform.

By connecting AI-generated answers to their supporting document passages and original PDF pages, it aims to make document intelligence more transparent, useful and trustworthy.

---

Project: PramaanSearch  
Category: AI / Document Intelligence  
Core Technologies: Next.js, TypeScript, MongoDB, Google Gemini  
Status: Hackathon prototype – ongoing development
