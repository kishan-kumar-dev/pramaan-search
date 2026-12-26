# PramaanSearch

### Multilingual AI-Powered Document Intelligence & Evidence Retrieval

PramaanSearch is an AI-powered document intelligence platform that enables users to upload PDF documents, ask questions in natural language, discover relevant information, and verify AI-generated answers using evidence from original documents.

The platform combines document processing, semantic search, keyword retrieval, multilingual question answering, and source citations to make information stored in documents easier to discover, understand, and verify.

Unlike traditional search systems, PramaanSearch focuses not only on finding relevant information but also on showing users where that information comes from.

---

## Live Demo

https://pramaan-search.vercel.app/

## GitHub Repository

https://github.com/kishan-kumar-dev/pramaan-search

## Demo Video

[Watch PramaanSearch – AI-Powered Multilingual Document Intelligence Demo](https://drive.google.com/file/d/1pzlWuxVYTdpej_xhpDs33wf5ZC3egiBc/view?usp=drive_link)

---

## 1. Problem Statement

Large collections of PDF documents contain valuable information, but finding specific answers manually can be time-consuming and difficult.

Traditional keyword-based search systems often struggle with:

- Understanding natural-language questions.
- Finding information based on meaning rather than exact keywords.
- Supporting multilingual queries.
- Retrieving relevant passages from large documents.
- Connecting generated answers to their original sources.
- Distinguishing available evidence from information that cannot be found.

PramaanSearch addresses these challenges through semantic search, hybrid retrieval, multilingual AI question answering, and evidence-based responses.

---

## 2. Key Features

### Document Management

- Upload PDF documents.
- Validate uploaded PDF files.
- Extract text page by page.
- Divide extracted content into searchable chunks.
- Generate embeddings for document passages.
- Store document metadata and searchable content in MongoDB.
- Store original PDF files using MongoDB GridFS.
- View uploaded documents through the dashboard.
- Detect duplicate document uploads.

### AI-Powered Document Search

- Search using natural-language queries.
- Semantic search using Gemini embeddings.
- Keyword-based retrieval.
- Hybrid retrieval combining semantic and keyword search.
- Reciprocal Rank Fusion (RRF) for combining retrieval rankings.
- Display relevant passages with source document information.

### Multilingual AI Assistant

Users can ask questions in:

- English
- Hindi
- Gujarati

The AI assistant uses retrieved document evidence to generate contextual answers.

### Evidence-Based Answers

PramaanSearch distinguishes between three types of information:

1. Evidence-supported

Information directly supported by retrieved document passages.

2. AI interpretation

An interpretation or conclusion derived from available evidence. It is distinguished from information explicitly stated in the document.

3. Not found

Information that cannot be established from the available document evidence.

### Evidence Explorer

- View retrieved document passages.
- Identify source document names.
- See page numbers and chunk information.
- Inspect evidence associated with generated answers.
- Follow citations to their supporting document pages.

### PDF Viewer

- Open original uploaded PDF documents.
- View PDFs inside the application.
- Open documents in a separate browser tab.
- Navigate to pages associated with citations.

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
- Gemini-powered question answering

### PDF Processing

- `unpdf` for PDF text extraction
- Page-level text processing
- Custom document chunking

### Search and Retrieval

- Keyword-based retrieval
- Semantic retrieval
- Cosine similarity
- Hybrid retrieval
- Reciprocal Rank Fusion (RRF)

### Document Understanding Integration

- BharatGen Patram 1.5 integration endpoint
- External inference service communication
- Automatic fallback to the working PDF extraction pipeline when Patram inference is unavailable

Important integration status: The Patram API forwarding and health-check routes are implemented. Actual Patram model inference requires an available, authenticated inference service with the model loaded and ready. When inference is unavailable, the application uses its `unpdf` and Gemini-based processing pipeline instead.

---

## 4. System Architecture

PramaanSearch follows a document ingestion and evidence retrieval architecture.

### Document Ingestion Workflow

1. A user uploads a PDF document.
2. The backend validates the uploaded file.
3. The PDF extraction pipeline extracts text page by page.
4. Extracted content is divided into smaller searchable chunks.
5. Gemini generates embeddings for the document chunks.
6. Document metadata and chunks are stored in MongoDB.
7. The original PDF is stored in MongoDB GridFS.
8. The document becomes available for search and question answering.

### Question Answering Workflow

1. A user enters a natural-language question.
2. The question is converted into a semantic embedding.
3. Keyword retrieval identifies passages containing relevant terms.
4. Semantic retrieval identifies passages with related meanings.
5. Reciprocal Rank Fusion combines the retrieval rankings.
6. Relevant evidence is passed to the AI answering workflow.
7. Gemini generates an answer based on the retrieved evidence.
8. The application displays the answer and supporting citations.
9. Users can inspect the evidence and open the original PDF.

### Architecture Diagram

```text
                         USER
                           |
                           v
                    Next.js Application
                           |
                  +--------+--------+
                  |                 |
                  v                 v
              PDF Upload       AI Assistant
                  |                 |
                  v                 v
            PDF Validation     User Question
                  |                 |
                  v                 v
         Document Extraction  Question Embedding
                  |                 |
                  v                 v
             Text Chunking    Hybrid Retrieval
                  |              /       \
                  v             v         v
          Gemini Embeddings  Keyword   Semantic
                  |          Search     Search
                  v             \       /
               MongoDB              RRF
                  |                  |
                  v                  v
               GridFS             Gemini AI
           Original PDFs              |
                                      v
                            Evidence-Based Answer
                                      |
                                      v
                               Citations & Sources
                                      |
                                      v
                                  PDF Viewer
```

---

## 5. Application Routes

| Route        | Description                               |
| ------------ | ----------------------------------------- |
| `/`          | Main homepage                             |
| `/dashboard` | Document upload and AI question answering |
| `/search`    | Evidence-based document search            |

---

## 6. Project Structure

The following is a representative overview of the project structure. Some internal component and library files are omitted for readability.

```text
pramaan-search/
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   ├── backfill-embeddings/
│   │   │   │   ├── duplicate-audit/
│   │   │   │   └── duplicate-cleanup/
│   │   │   │
│   │   │   ├── ask/
│   │   │   │   └── route.ts
│   │   │   │
│   │   │   ├── db-test/
│   │   │   │   └── route.ts
│   │   │   │
│   │   │   ├── documents/
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── file/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── extract/
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   │
│   │   │   ├── extract/
│   │   │   │   └── route.ts
│   │   │   │
│   │   │   ├── patram/
│   │   │   │   ├── extract/
│   │   │   │   └── health/
│   │   │   │
│   │   │   └── search/
│   │   │       └── route.ts
│   │   │
│   │   ├── dashboard/
│   │   ├── search/
│   │   ├── page.tsx
│   │   └── layout.tsx
│   │
│   ├── components/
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

## 7. Getting Started

### Prerequisites

Install or configure the following:

- Node.js 22 or a compatible supported version.
- npm.
- MongoDB Atlas account.
- Google Gemini API key.

### Step 1: Clone the Repository

```bash
git clone https://github.com/kishan-kumar-dev/pramaan-search.git
```

Navigate into the project directory:

```bash
cd pramaan-search
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following configuration:

```env
MONGODB_URI=your_mongodb_connection_string
MONGODB_DATABASE=pramaansearch
GEMINI_API_KEY=your_gemini_api_key
```

Optional Patram integration settings:

```env
PATRAM_API_URL=your_patram_inference_service_url
PATRAM_API_SECRET=your_patram_api_secret
```

Replace the placeholder values with your own credentials.

The Patram variables are only required when configuring an external Patram inference service.

Security notice: Never commit `.env.local`, API keys, database credentials, or service secrets to GitHub.

### Step 4: Start the Development Server

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

### Step 5: Run TypeScript Validation

```bash
npx tsc --noEmit
```

### Step 6: Create a Production Build

```bash
npm run build
```

### Step 7: Start the Production Server

```bash
npm run start
```

---

## 8. Environment Variables

| Variable            | Required | Description                                  |
| ------------------- | -------- | -------------------------------------------- |
| `MONGODB_URI`       | Yes      | MongoDB Atlas connection string              |
| `MONGODB_DATABASE`  | Yes      | MongoDB database name                        |
| `GEMINI_API_KEY`    | Yes      | Google Gemini API key                        |
| `PATRAM_API_URL`    | Optional | External Patram inference service URL        |
| `PATRAM_API_SECRET` | Optional | Authentication secret for the Patram service |

Keep all credentials private and configure them securely in production environments.

---

## 9. Database Design

PramaanSearch uses MongoDB to manage document metadata, extracted content, and searchable passages.

### Documents Collection

Stores information about uploaded documents, including:

- Document ID.
- Original filename.
- File size.
- Page count.
- Extracted text information.
- Upload timestamp.
- File hash and content hash.
- GridFS file reference.
- Embedding and processing metadata.

### Chunks Collection

Stores searchable document passages, including:

- Document ID.
- Page number.
- Chunk index.
- Extracted text.
- Embedding vector.
- Embedding model information.
- Embedding dimensions.

### GridFS Storage

Original PDF files are stored in a GridFS bucket named:

```text
pdfFiles
```

GridFS allows the application to retrieve original PDF documents independently of extracted text and searchable chunks.

---

## 10. API Endpoints

| Method | Endpoint                         | Purpose                                   |
| ------ | -------------------------------- | ----------------------------------------- |
| GET    | `/api/documents`                 | Retrieve uploaded document information    |
| POST   | `/api/documents/extract`         | Upload and process PDF documents          |
| GET    | `/api/documents/[id]`            | Retrieve document information             |
| DELETE | `/api/documents/[id]`            | Delete a document                         |
| GET    | `/api/documents/[id]/file`       | Retrieve the original PDF                 |
| POST   | `/api/ask`                       | Ask questions about uploaded documents    |
| GET    | `/api/search`                    | Search document content                   |
| GET    | `/api/db-test`                   | Test database connectivity                |
| POST   | `/api/admin/backfill-embeddings` | Generate embeddings for existing chunks   |
| GET    | `/api/admin/duplicate-audit`     | Audit duplicate document records          |
| POST   | `/api/admin/duplicate-cleanup`   | Run duplicate cleanup                     |
| GET    | `/api/patram/health`             | Check Patram service connectivity         |
| POST   | `/api/patram/extract`            | Forward PDF extraction requests to Patram |

Administrative endpoints should be protected appropriately before public production deployment.

---

## 11. Search Methodology

PramaanSearch combines traditional keyword retrieval with semantic retrieval to identify relevant document passages.

### Keyword Retrieval

Finds passages using query-related terms and keyword matching.

### Semantic Retrieval

Uses Gemini embeddings to identify passages with similar meanings, even when the wording differs.

### Embeddings

Document passages and user questions are represented as numerical vectors using:

```text
gemini-embedding-001
```

The configured embedding dimension is:

```text
768
```

### Cosine Similarity

Cosine similarity measures the relationship between question and document embedding vectors.

### Hybrid Retrieval

The application combines keyword and semantic retrieval to improve evidence discovery.

### Reciprocal Rank Fusion

RRF combines the rankings produced by different retrieval methods, helping relevant passages achieve stronger overall rankings.

The resulting evidence is used by the AI answering workflow.

---

## 12. Patram 1.5 Integration

PramaanSearch includes an integration layer for BharatGen Patram 1.5, intended to support document understanding through an external inference service.

The integration includes:

- A Patram extraction API route.
- Request validation.
- Service authentication.
- PDF forwarding.
- Service health checks.
- Handling of unavailable inference services.

### Current Integration Status

The Patram forwarding and health-check functionality is implemented.

Actual model inference requires a running inference service with Patram loaded and ready.

When Patram inference is unavailable, the application uses its working PDF processing fallback based on:

- `unpdf` for PDF text extraction.
- Gemini embeddings for semantic retrieval.
- MongoDB for document and chunk storage.
- Gemini-powered question answering.

Important: API connectivity does not by itself mean that Patram model inference is operational. The deployed application should not be described as running live Patram inference unless the external inference service is available and successfully processing requests.

---

## 13. Current Limitations and Future Improvements

The following improvements are planned:

- OCR support for scanned and image-only PDFs.
- Improved retrieval relevance and ranking.
- Highlighting exact cited text inside original PDFs.
- More advanced evidence inspection.
- Improved document lifecycle and storage cleanup.
- Authentication and document ownership management.
- Additional document formats.
- Improved multilingual document understanding.
- Production-ready Patram inference deployment.

These are planned enhancements and should not be considered implemented features.

---

## 14. Security Considerations

- Store API keys and database credentials in environment variables.
- Never commit `.env.local` to version control.
- Validate uploaded files before processing.
- Apply file size and page-count limits.
- Protect administrative endpoints.
- Implement authentication and authorization before multi-user production deployment.
- Apply appropriate API rate limits and upload protections.
- Secure external inference service communication.

Development-stage notice: PramaanSearch is currently a development-stage application. Additional authentication, authorization, monitoring, and security controls are required before handling sensitive documents in a production environment.

---

## 15. Conclusion

PramaanSearch combines document processing, semantic retrieval, multilingual AI, and evidence-based question answering into a single platform.

By connecting AI-generated answers to supporting document passages and original PDF pages, PramaanSearch aims to make document intelligence more transparent, accessible, and verifiable.

---

## Project Information

| Detail                 | Information                      |
| ---------------------- | -------------------------------- |
| Project                | PramaanSearch                    |
| Category               | AI / Document Intelligence       |
| Frontend               | Next.js, React, TypeScript       |
| Backend                | Next.js API Routes, Node.js      |
| Database               | MongoDB Atlas                    |
| AI                     | Google Gemini                    |
| PDF Processing         | unpdf                            |
| Document Understanding | BharatGen Patram 1.5 integration |
| Status                 | Ongoing development              |

---

Built for multilingual document intelligence and evidence-based information retrieval.
