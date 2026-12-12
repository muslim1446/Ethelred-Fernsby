export interface EditionBook {
  part: string;
  title: string;
  chaptersRange: [number, number];
  startPage: number;
}

export interface EditionChapterSummary {
  number: number;
  title: string;
  dateSpan: string;
  age: number | string;
  schoolYear: string;
  keyLocations: string[];
  wordCount: number;
  startPage: number;
  pageCount: number;
  excerpt: string;
}

export interface EditionManifest {
  title: string;
  author: string;
  dateSpan: string;
  pdfUrl: string;
  pdfFileName: string;
  fileSizeBytes: number;
  totalPages: number;
  frontmatterPages: number;
  bodyPages: number;
  totalWords: number;
  chapterCount: number;
  trimSize: string;
  typography: string;
  books: EditionBook[];
  chapters: EditionChapterSummary[];
}

export interface ReaderBlock {
  type: 'date' | 'specimen' | 'paragraph';
  html: string;
  isOpening: boolean;
}

export interface ReaderChapter {
  number: number;
  title: string;
  dateSpan: string;
  age: number | string;
  schoolYear: string;
  startPage: number;
  blocks: ReaderBlock[];
}

export interface ReaderBookData {
  part: string;
  title: string;
  chapters: ReaderChapter[];
}
