"use client";

import { NewCategoryDialog } from "@/components/new-category-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { lightenColor } from "@/lib/color-utils";
import { cn } from "@/lib/utils";
import type { Folder, Note } from "@/types";
import {
  Plus,
  Trash,
  X,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Sparkles,
  Tag,
  FileText,
  CheckCircle,
  Loader2,
  Book,
  AlertCircle,
} from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

interface NoteEditorProps {
  note: Note | null;
  folders: Folder[];
  onSave: (note: Note) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
  onAddFolder?: (folder: Folder) => void;
}

interface FormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontSize: string;
  textAlign: string;
}

interface GlossaryTerm {
  term: string;
  definition: string;
  startIndex: number;
  endIndex: number;
}

interface GrammarError {
  text: string;
  message: string;
  startIndex: number;
  endIndex: number;
  suggestions: string[];
}

interface AIFeatures {
  summary: string;
  tags: string[];
  glossaryTerms: GlossaryTerm[];
  grammarErrors: GrammarError[];
}

export function NoteEditor({
  note,
  folders,
  onSave,
  onClose,
  onDelete,
  onAddFolder,
}: NoteEditorProps) {
  const [editedNote, setEditedNote] = useState<Note>(
    note || {
      id: Date.now().toString(),
      title: "",
      content: "",
      folderId: folders[0]?.id || "",
      createdAt: new Date(),
      updatedAt: new Date(),
    }
  );

  const [isVisible, setIsVisible] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isNewCategoryOpen, setIsNewCategoryOpen] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: "",
    color: "#4f46e5",
  });
  const [titleError, setTitleError] = useState(false);
  const [formatState, setFormatState] = useState<FormatState>({
    bold: false,
    italic: false,
    underline: false,
    fontSize: "16",
    textAlign: "left",
  });

  // AI Features State
  const [aiFeatures, setAIFeatures] = useState<AIFeatures>({
    summary: "",
    tags: [],
    glossaryTerms: [],
    grammarErrors: [],
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showGlossary, setShowGlossary] = useState(true);
  const [showGrammar, setShowGrammar] = useState(true);
  const [hoveredTerm, setHoveredTerm] = useState<GlossaryTerm | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const currentFolder = folders.find((f) => f.id === editedNote.folderId);

  // Mock AI API calls - Replace with actual API calls
  const analyzeContent = useCallback(async (content: string, title: string) => {
    if (!content.trim() || content.length < 50) return;

    setIsAnalyzing(true);

    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock AI responses - Replace with actual API calls
      const mockSummary = generateMockSummary(content);
      const mockTags = generateMockTags(content, title);
      const mockGlossary = generateMockGlossary(content);
      const mockGrammar = generateMockGrammarErrors(content);

      setAIFeatures({
        summary: mockSummary,
        tags: mockTags,
        glossaryTerms: mockGlossary,
        grammarErrors: mockGrammar,
      });
    } catch (error) {
      console.error("AI analysis failed:", error);
      toast.error("AI analysis failed");
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  // Mock functions - Replace with actual API calls
  const generateMockSummary = (content: string): string => {
    const sentences = content.split(".").filter((s) => s.trim().length > 10);
    if (sentences.length === 0) return "";

    const firstSentence = sentences[0].trim() + ".";
    const summary =
      firstSentence.length > 100
        ? firstSentence.substring(0, 100) + "..."
        : firstSentence;

    return `Summary: ${summary}`;
  };

  const generateMockTags = (content: string, title: string): string[] => {
    const commonWords = [
      "the",
      "and",
      "or",
      "but",
      "in",
      "on",
      "at",
      "to",
      "for",
      "of",
      "with",
      "by",
      "a",
      "an",
    ];
    const words = (title + " " + content)
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter((word) => word.length > 3 && !commonWords.includes(word));

    const wordCount = words.reduce((acc, word) => {
      acc[word] = (acc[word] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(wordCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  };

  const generateMockGlossary = (content: string): GlossaryTerm[] => {
    const technicalTerms: Record<string, string> = {
      algorithm:
        "A step-by-step procedure for calculations, data processing, and automated reasoning tasks.",
      API: "Application Programming Interface - a set of protocols and tools for building software applications.",
      database:
        "An organized collection of structured information, or data, typically stored electronically.",
      framework:
        "A platform for developing software applications that provides a foundation structure.",
      "machine learning":
        "A type of artificial intelligence that enables computers to learn without being explicitly programmed.",
      "neural network":
        "A computing system inspired by biological neural networks that constitute animal brains.",
      "cloud computing":
        'The delivery of computing services over the internet ("the cloud").',
      encryption:
        "The process of converting information into a secret code that hides its true meaning.",
      blockchain:
        "A distributed ledger technology that maintains a continuously growing list of records.",
      cybersecurity:
        "The practice of protecting systems, networks, and programs from digital attacks.",
    };

    const terms: GlossaryTerm[] = [];
    const lowerContent = content.toLowerCase();

    Object.entries(technicalTerms).forEach(([term, definition]) => {
      const index = lowerContent.indexOf(term.toLowerCase());
      if (index !== -1) {
        terms.push({
          term,
          definition,
          startIndex: index,
          endIndex: index + term.length,
        });
      }
    });

    return terms;
  };

  const generateMockGrammarErrors = (content: string): GrammarError[] => {
    const errors: GrammarError[] = [];

    // Simple grammar checks
    const patterns = [
      {
        regex: /\bi\s/gi,
        message: "Use 'I' (capital) instead of 'i'",
        suggestions: ["I"],
      },
      {
        regex: /\bthere\s+are\s+\d+\s+\w+\b/gi,
        message: "Consider using 'there is' for singular subjects",
        suggestions: ["there is"],
      },
      {
        regex: /\byou\s+was\b/gi,
        message: "Use 'you were' instead of 'you was'",
        suggestions: ["you were"],
      },
    ];

    patterns.forEach((pattern) => {
      let match;
      while ((match = pattern.regex.exec(content)) !== null) {
        errors.push({
          text: match[0],
          message: pattern.message,
          startIndex: match.index,
          endIndex: match.index + match[0].length,
          suggestions: pattern.suggestions,
        });
      }
    });

    return errors;
  };

  useEffect(() => {
    requestAnimationFrame(() => {
      setIsVisible(true);
      titleRef.current?.focus();
    });

    if (contentRef.current && editedNote.content) {
      contentRef.current.innerHTML = editedNote.content;
    }

    return () => setIsVisible(false);
  }, []);

  // Debounced content analysis
  useEffect(() => {
    const timer = setTimeout(() => {
      const plainText = contentRef.current?.textContent || "";
      if (plainText.trim().length > 50) {
        analyzeContent(plainText, editedNote.title);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [editedNote.content, editedNote.title, analyzeContent]);

  const updateFormatState = () => {
    if (!contentRef.current) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    setFormatState({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      fontSize: document.queryCommandValue("fontSize") || "16",
      textAlign: document.queryCommandValue("justifyLeft")
        ? "left"
        : document.queryCommandValue("justifyCenter")
        ? "center"
        : document.queryCommandValue("justifyRight")
        ? "right"
        : "left",
    });
  };

  const executeCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    contentRef.current?.focus();
    updateFormatState();
    handleContentChange();
  };

  const handleBold = () => executeCommand("bold");
  const handleItalic = () => executeCommand("italic");
  const handleUnderline = () => executeCommand("underline");
  const handleAlignLeft = () => executeCommand("justifyLeft");
  const handleAlignCenter = () => executeCommand("justifyCenter");
  const handleAlignRight = () => executeCommand("justifyRight");

  const handleFontSize = (size: string) => {
    const sizeMap: { [key: string]: string } = {
      "12": "1",
      "14": "2",
      "16": "3",
      "18": "4",
      "24": "5",
      "32": "6",
      "48": "7",
    };
    executeCommand("fontSize", sizeMap[size] || "3");
    handleContentChange();
  };

  const handleContentChange = () => {
    if (contentRef.current) {
      setEditedNote({
        ...editedNote,
        content: contentRef.current.innerHTML,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const handleTermHover = (term: GlossaryTerm | null) => {
    setHoveredTerm(term);
  };

  const applyHighlighting = () => {
    if (!contentRef.current || (!showGlossary && !showGrammar)) return;

    const content = contentRef.current.textContent || "";
    let highlightedContent = content;
    let offset = 0;

    // Apply glossary highlighting
    if (showGlossary) {
      aiFeatures.glossaryTerms
        .sort((a, b) => a.startIndex - b.startIndex)
        .forEach((term) => {
          const start = term.startIndex + offset;
          const end = term.endIndex + offset;
          const beforeTerm = highlightedContent.substring(0, start);
          const termText = highlightedContent.substring(start, end);
          const afterTerm = highlightedContent.substring(end);

          const highlightedTerm = `<span class="glossary-term bg-blue-100 hover:bg-blue-200 cursor-help rounded px-1" data-term="${encodeURIComponent(
            JSON.stringify(term)
          )}">${termText}</span>`;

          highlightedContent = beforeTerm + highlightedTerm + afterTerm;
          offset += highlightedTerm.length - termText.length;
        });
    }

    // Apply grammar error highlighting
    if (showGrammar) {
      aiFeatures.grammarErrors
        .sort((a, b) => b.startIndex - a.startIndex) // Reverse order to maintain indices
        .forEach((error) => {
          const regex = new RegExp(escapeRegExp(error.text), "gi");
          highlightedContent = highlightedContent.replace(
            regex,
            `<span class="grammar-error border-b-2 border-red-400 border-dotted cursor-help" title="${error.message}">$&</span>`
          );
        });
    }

    if (highlightedContent !== content) {
      contentRef.current.innerHTML = highlightedContent;
    }
  };

  const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  };

  useEffect(() => {
    applyHighlighting();
  }, [aiFeatures, showGlossary, showGrammar]);

  const handleSave = () => {
    if (!editedNote.title.trim()) {
      setTitleError(true);
      toast.error("Please add a title to your note");
      titleRef.current?.focus();
      return;
    }

    const updatedNote = {
      ...editedNote,
      title: editedNote.title.trim(),
      content: contentRef.current?.innerHTML || "",
      updatedAt: new Date(),
    };

    onSave(updatedNote);
    toast.success("Note saved successfully");
  };

  const handleDelete = () => {
    if (editedNote.id) {
      toast.promise(
        new Promise<void>((resolve) => {
          if (confirm("Are you sure you want to delete this note?")) {
            onDelete(editedNote.id);
            onClose();
          }
          resolve();
        }),
        {
          loading: "Deleting note...",
          success: "Note deleted successfully",
          error: "Failed to delete note",
        }
      );
    }
  };

  const wordCount = contentRef.current
    ? contentRef.current.textContent?.trim().split(/\s+/).filter(Boolean)
        .length || 0
    : 0;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      <div
        style={{ backdropFilter: "blur(10px)" }}
        className={cn(
          "fixed right-0 top-0 h-full w-full sm:w-[50rem] bg-white z-50 shadow-xl flex transition-transform duration-300 ease-in-out",
          isVisible ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div
          className="inset-0 h-full absolute w-full z-[49]"
          style={{ backgroundColor: lightenColor(currentFolder?.color, 80) }}
        />

        {/* Main Editor */}
        <div className="flex-1 flex flex-col relative z-50">
          {/* Header */}
          <div className="flex items-center justify-end p-4">
            <div className="flex items-center gap-2">
              <button
                onClick={handleDelete}
                className="p-2 text-zinc-500 hover:text-red-500 rounded-lg hover:bg-zinc-100 transition-colors"
                aria-label="Delete note"
              >
                <Trash size={18} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors"
                aria-label="Close editor"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="px-4">
            <input
              ref={titleRef}
              type="text"
              placeholder="Title"
              value={editedNote.title}
              onChange={(e) => {
                setEditedNote({ ...editedNote, title: e.target.value });
                if (e.target.value.trim()) setTitleError(false);
              }}
              className={cn(
                "w-full title-font text-4xl tracking-tight mb-4 bg-transparent border-none focus:outline-none focus:ring-0 p-0",
                titleError && "placeholder:text-red-400"
              )}
              aria-invalid={titleError}
            />
            {titleError && (
              <div className="text-red-500 text-sm mb-2">
                Please add a title to your note
              </div>
            )}
          </div>

          {/* Formatting Toolbar */}
          <div className="px-4 mb-4">
            <div className="flex items-center gap-1 p-2 bg-white/80 rounded-lg border border-zinc-200 flex-wrap">
              <button
                onClick={handleBold}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.bold && "bg-zinc-200"
                )}
                title="Bold"
              >
                <Bold size={16} />
              </button>
              <button
                onClick={handleItalic}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.italic && "bg-zinc-200"
                )}
                title="Italic"
              >
                <Italic size={16} />
              </button>
              <button
                onClick={handleUnderline}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.underline && "bg-zinc-200"
                )}
                title="Underline"
              >
                <Underline size={16} />
              </button>

              <div className="w-px h-6 bg-zinc-300 mx-1" />

              <button
                onClick={handleAlignLeft}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.textAlign === "left" && "bg-zinc-200"
                )}
                title="Align Left"
              >
                <AlignLeft size={16} />
              </button>
              <button
                onClick={handleAlignCenter}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.textAlign === "center" && "bg-zinc-200"
                )}
                title="Align Center"
              >
                <AlignCenter size={16} />
              </button>
              <button
                onClick={handleAlignRight}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  formatState.textAlign === "right" && "bg-zinc-200"
                )}
                title="Align Right"
              >
                <AlignRight size={16} />
              </button>

              <div className="w-px h-6 bg-zinc-300 mx-1" />

              <div className="flex items-center gap-1">
                <Type size={16} className="text-zinc-600" />
                <Select
                  value={formatState.fontSize}
                  onValueChange={handleFontSize}
                >
                  <SelectTrigger className="w-16 h-8 text-xs border-none bg-transparent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["12", "14", "16", "18", "24", "32", "48"].map((size) => (
                      <SelectItem key={size} value={size}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-px h-6 bg-zinc-300 mx-1" />

              {/* AI Feature Toggles */}
              <button
                onClick={() => setShowGlossary(!showGlossary)}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  showGlossary && "bg-blue-200"
                )}
                title="Toggle Glossary Highlighting"
              >
                <Book size={16} />
              </button>
              <button
                onClick={() => setShowGrammar(!showGrammar)}
                className={cn(
                  "p-2 rounded hover:bg-zinc-100 transition-colors",
                  showGrammar && "bg-red-200"
                )}
                title="Toggle Grammar Check"
              >
                <CheckCircle size={16} />
              </button>
            </div>
          </div>

          {/* Content Editor */}
          <div className="flex-1 overflow-auto px-4">
            <div
              ref={contentRef}
              contentEditable
              onInput={handleContentChange}
              onKeyUp={updateFormatState}
              onMouseUp={updateFormatState}
              onMouseMove={handleMouseMove}
              className="w-full h-full min-h-[200px] resize-none bg-transparent border-none focus:outline-none p-0 text-zinc-700 leading-relaxed"
              style={{ whiteSpace: "pre-wrap" }}
              data-placeholder="Write your note here..."
              suppressContentEditableWarning={true}
            />
            <style jsx>{`
              [contenteditable]:empty:before {
                content: attr(data-placeholder);
                color: #a1a1aa;
                pointer-events: none;
              }
              .glossary-term {
                transition: all 0.2s;
              }
              .grammar-error {
                transition: all 0.2s;
              }
            `}</style>
          </div>

          {/* Footer */}
          <div className="p-4 flex gap-2 flex-col items-end">
            <div className="flex items-center gap-2 justify-between w-full">
              <Select
                value={editedNote.folderId}
                onValueChange={(value) =>
                  setEditedNote({ ...editedNote, folderId: value })
                }
              >
                <SelectTrigger className="w-[180px] h-8 rounded-lg border-none">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {folders.map((folder) => (
                    <SelectItem key={folder.id} value={folder.id}>
                      <div className="flex items-center gap-2 flex-row">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: folder.color }}
                        />
                        {folder.name}
                      </div>
                    </SelectItem>
                  ))}
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => setIsNewCategoryOpen(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Category
                  </Button>
                </SelectContent>
              </Select>
              <div className="text-sm text-zinc-500">
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </div>
            </div>
            <button
              onClick={handleSave}
              className="w-full py-2 px-4 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors"
            >
              Save Note
            </button>
          </div>
        </div>

        {/* AI Features Sidebar */}
        <div className="w-80 border-l border-zinc-200 bg-white/95 backdrop-blur-sm relative z-50 flex flex-col">
          <div className="p-4 border-b border-zinc-200">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Sparkles size={20} className="text-blue-500" />
              AI Insights
              {isAnalyzing && (
                <Loader2 size={16} className="animate-spin text-blue-500" />
              )}
            </h3>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-6">
            {/* AI Summary */}
            <div>
              <h4 className="font-medium text-sm text-zinc-600 mb-2 flex items-center gap-2">
                <FileText size={16} />
                Summary
              </h4>
              {aiFeatures.summary ? (
                <p className="text-sm text-zinc-700 bg-zinc-50 rounded-lg p-3">
                  {aiFeatures.summary}
                </p>
              ) : (
                <p className="text-sm text-zinc-500 italic">
                  {isAnalyzing
                    ? "Generating summary..."
                    : "Write more content for AI summary"}
                </p>
              )}
            </div>

            {/* AI Tags */}
            <div>
              <h4 className="font-medium text-sm text-zinc-600 mb-2 flex items-center gap-2">
                <Tag size={16} />
                Suggested Tags
              </h4>
              {aiFeatures.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {aiFeatures.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 italic">
                  {isAnalyzing
                    ? "Generating tags..."
                    : "Write more content for tag suggestions"}
                </p>
              )}
            </div>

            {/* Glossary Terms */}
            <div>
              <h4 className="font-medium text-sm text-zinc-600 mb-2 flex items-center gap-2">
                <Book size={16} />
                Glossary ({aiFeatures.glossaryTerms.length})
              </h4>
              {aiFeatures.glossaryTerms.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-auto">
                  {aiFeatures.glossaryTerms.map((term, index) => (
                    <div key={index} className="p-2 bg-blue-50 rounded-lg">
                      <div className="font-medium text-sm text-blue-800">
                        {term.term}
                      </div>
                      <div className="text-xs text-blue-600 mt-1">
                        {term.definition}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 italic">
                  No technical terms found
                </p>
              )}
            </div>

            {/* Grammar Errors */}
            <div>
              <h4 className="font-medium text-sm text-zinc-600 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                Grammar Issues ({aiFeatures.grammarErrors.length})
              </h4>
              {aiFeatures.grammarErrors.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-auto">
                  {aiFeatures.grammarErrors.map((error, index) => (
                    <div key={index} className="p-2 bg-red-50 rounded-lg">
                      <div className="font-medium text-sm text-red-800">
                        "{error.text}"
                      </div>
                      <div className="text-xs text-red-600 mt-1">
                        {error.message}
                      </div>
                      {error.suggestions.length > 0 && (
                        <div className="mt-1">
                          <span className="text-xs text-red-500">
                            Suggestions:{" "}
                          </span>
                          {error.suggestions.map((suggestion, i) => (
                            <span
                              key={i}
                              className="text-xs bg-red-100 px-1 rounded mr-1"
                            >
                              {suggestion}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 italic">
                  No grammar issues detected
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Glossary Tooltip */}
      {hoveredTerm && (
        <div
          className="fixed z-[60] bg-black text-white text-sm p-3 rounded-lg shadow-lg max-w-xs pointer-events-none"
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 40,
          }}
        >
          <div className="font-semibold">{hoveredTerm.term}</div>
          <div className="mt-1">{hoveredTerm.definition}</div>
        </div>
      )}

      <NewCategoryDialog
        open={isNewCategoryOpen}
        onOpenChange={setIsNewCategoryOpen}
        newCategory={newCategory}
        setNewCategory={setNewCategory}
        onAddFolder={onAddFolder}
        onCategoryCreated={(folderId) =>
          setEditedNote({ ...editedNote, folderId })
        }
      />
    </>
  );
}
