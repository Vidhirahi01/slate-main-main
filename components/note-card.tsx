"use client";

import type { Folder, Note } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { Star, Lock, Unlock, Eye, EyeOff, AlertCircle } from "lucide-react";
import { memo, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface NoteCardProps {
  note: Note;
  folders: Folder[];
  onClick: (note: Note) => void;
  onToggleStar?: (noteId: string, starred: boolean) => void;
  onToggleEncryption?: (
    noteId: string,
    encrypted: boolean,
    password?: string
  ) => void;
}

interface EncryptionState {
  isEncrypted: boolean;
  isLocked: boolean;
}

export const NoteCard = memo(
  function NoteCard({
    note,
    folders,
    onClick,
    onToggleStar,
    onToggleEncryption,
  }: NoteCardProps) {
    const getFolderColor = (folderId: string): string => {
      const folder = folders.find((f) => f.id === folderId);
      return folder?.color || "#ffffff";
    };

    const backgroundColor = getFolderColor(note.folderId);
    const bgColorWithOpacity = `${backgroundColor}20`;
    const shadowColor = `${backgroundColor}30`;
    const [formattedDate, setFormattedDate] = useState("Loading...");

    // Encryption state - in production, this would come from the note data
    const [encryptionState, setEncryptionState] = useState<EncryptionState>({
      isEncrypted: note.metadata?.isEncrypted || false,
      isLocked: note.metadata?.isLocked || false,
    });

    // Password dialog state
    const [showPasswordDialog, setShowPasswordDialog] = useState(false);
    const [passwordInput, setPasswordInput] = useState("");
    const [passwordAction, setPasswordAction] = useState<"encrypt" | "decrypt">(
      "encrypt"
    );
    const [showPassword, setShowPassword] = useState(false);

    // Simple encryption/decryption (replace with proper encryption in production)
    const encryptText = (text: string, password: string): string => {
      let encrypted = "";
      for (let i = 0; i < text.length; i++) {
        encrypted += String.fromCharCode(
          text.charCodeAt(i) ^ password.charCodeAt(i % password.length)
        );
      }
      return btoa(encrypted);
    };

    const decryptText = (encryptedText: string, password: string): string => {
      try {
        const encrypted = atob(encryptedText);
        let decrypted = "";
        for (let i = 0; i < encrypted.length; i++) {
          decrypted += String.fromCharCode(
            encrypted.charCodeAt(i) ^ password.charCodeAt(i % password.length)
          );
        }
        return decrypted;
      } catch (error) {
        throw new Error("Invalid password or corrupted data");
      }
    };

    useEffect(() => {
      if (note.updatedAt) {
        setFormattedDate(
          formatDistanceToNow(new Date(note.updatedAt), {
            addSuffix: true,
          })
        );
      } else {
        setFormattedDate("Just now");
      }
    }, [note.updatedAt]);

    // Update encryption state when note changes
    useEffect(() => {
      setEncryptionState({
        isEncrypted: note.metadata?.isEncrypted || false,
        isLocked: note.metadata?.isLocked || false,
      });
    }, [note.metadata]);

    const handleLockClick = (e: React.MouseEvent) => {
      e.stopPropagation();

      if (encryptionState.isEncrypted && encryptionState.isLocked) {
        // Decrypt note
        setPasswordAction("decrypt");
        setShowPasswordDialog(true);
      } else if (encryptionState.isEncrypted && !encryptionState.isLocked) {
        // Lock already encrypted note
        if (onToggleEncryption) {
          onToggleEncryption(note.id, true);
        }
        setEncryptionState((prev) => ({ ...prev, isLocked: true }));
        toast.success("Note locked");
      } else {
        // First time encryption
        setPasswordAction("encrypt");
        setShowPasswordDialog(true);
      }
    };

    const handlePasswordSubmit = () => {
      if (!passwordInput.trim()) {
        toast.error("Please enter a password");
        return;
      }

      try {
        if (passwordAction === "encrypt") {
          // Encrypt the note
          if (onToggleEncryption) {
            onToggleEncryption(note.id, true, passwordInput);
          }
          setEncryptionState({ isEncrypted: true, isLocked: true });
          toast.success("Note encrypted and locked");
        } else {
          // Decrypt the note
          if (
            note.metadata?.encryptedContent &&
            note.metadata?.encryptedTitle
          ) {
            try {
              // Verify password by trying to decrypt
              decryptText(note.metadata.encryptedContent, passwordInput);
              decryptText(note.metadata.encryptedTitle, passwordInput);

              if (onToggleEncryption) {
                onToggleEncryption(note.id, false, passwordInput);
              }
              setEncryptionState({ isEncrypted: true, isLocked: false });
              toast.success("Note unlocked");
            } catch (error) {
              toast.error("Incorrect password");
              return;
            }
          }
        }

        setPasswordInput("");
        setShowPasswordDialog(false);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Operation failed"
        );
      }
    };

    const handleCardClick = () => {
      if (encryptionState.isEncrypted && encryptionState.isLocked) {
        // Show password dialog for locked notes
        setPasswordAction("decrypt");
        setShowPasswordDialog(true);
      } else {
        // Open note normally
        onClick(note);
      }
    };

    // Display logic for encrypted/locked notes
    const getDisplayTitle = () => {
      if (encryptionState.isEncrypted && encryptionState.isLocked) {
        return "🔒 Encrypted Note";
      }
      return note.title || "Untitled";
    };

    const getDisplayContent = () => {
      if (encryptionState.isEncrypted && encryptionState.isLocked) {
        return "This note is password protected. Click to unlock.";
      }
      return note.content || "No content";
    };

    return (
      <>
        <div
          onClick={handleCardClick}
          style={
            {
              backgroundColor: bgColorWithOpacity,
              "--shadow-color": shadowColor,
            } as React.CSSProperties
          }
          className={`rounded-2xl p-4 aspect-square shadow-none hover:scale-[1.02] transition-all duration-200 cursor-pointer flex flex-col h-full justify-between overflow-hidden ${
            encryptionState.isLocked ? "opacity-80" : ""
          }`}
        >
          <div className="flex flex-col items-start">
            <div className="flex items-center justify-between w-full mb-2">
              <div
                style={{
                  backgroundColor: bgColorWithOpacity,
                }}
                className="text-xs px-3 gap-1 pl-2 py-1 rounded-full flex items-center"
              >
                <div
                  className="min-h-2 min-w-2 rounded-full"
                  style={{ backgroundColor }}
                />
                {note.folderId && (
                  <span>
                    {folders.find((f) => f.id === note.folderId)?.name ||
                      "No Folder"}
                  </span>
                )}
              </div>

              {/* Encryption status indicator */}
              {encryptionState.isEncrypted && (
                <div className="flex items-center gap-1">
                  {encryptionState.isLocked ? (
                    <div className="text-red-500 bg-red-50 rounded-full p-1">
                      <Lock size={12} />
                    </div>
                  ) : (
                    <div className="text-yellow-500 bg-yellow-50 rounded-full p-1">
                      <Unlock size={12} />
                    </div>
                  )}
                </div>
              )}
            </div>

            <h3 className="text-3xl line-clamp-1 mb-2 overflow-hidden text-ellipsis title-font max-w-full">
              {getDisplayTitle()}
            </h3>
            <p
              className={`text-sm mb-3 line-clamp-2 sm:line-clamp-4 md:line-clamp-5 lg:line-clamp-6 overflow-hidden ${
                encryptionState.isLocked
                  ? "text-zinc-500 italic"
                  : "text-zinc-600"
              }`}
            >
              {getDisplayContent()}
            </p>
          </div>

          <div className="flex w-full flex-row items-center">
            <p className="text-zinc-400 text-xs mt-full">{formattedDate}</p>
            <div className="ml-auto flex items-center gap-2">
              {/* Lock/Unlock Button */}
              <button
                onClick={handleLockClick}
                className={`transition-colors ${
                  encryptionState.isLocked
                    ? "text-red-500 hover:text-red-600"
                    : encryptionState.isEncrypted
                    ? "text-yellow-500 hover:text-yellow-600"
                    : "text-zinc-400 hover:text-zinc-600"
                }`}
                aria-label={
                  encryptionState.isLocked ? "Unlock note" : "Lock note"
                }
              >
                {encryptionState.isLocked ? (
                  <Lock size={18} />
                ) : (
                  <Unlock size={18} />
                )}
              </button>

              {/* Star Button */}
              {onToggleStar && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(note.id, !note.starred);
                    toast.success("Successfully pinned Note!", {
                      description: note.title,
                    });
                  }}
                  aria-label={note.starred ? "Unstar note" : "Star note"}
                >
                  <Star
                    size={18}
                    className={`${
                      note.starred
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-zinc-400 hover:text-yellow-400"
                    } transition-colors`}
                  />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Password Dialog */}
        {showPasswordDialog && (
          <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Lock size={20} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">
                    {passwordAction === "encrypt"
                      ? "Encrypt Note"
                      : "Unlock Note"}
                  </h3>
                  <p className="text-sm text-zinc-500">
                    {passwordAction === "encrypt"
                      ? "Enter a password to encrypt and protect this note"
                      : "Enter the password to unlock this note"}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-zinc-700 mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && handlePasswordSubmit()
                      }
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                      placeholder="Enter password"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {passwordAction === "encrypt" && (
                  <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <div className="flex items-start gap-2">
                      <AlertCircle
                        size={16}
                        className="text-amber-600 mt-0.5 flex-shrink-0"
                      />
                      <div className="text-sm text-amber-800">
                        <strong>Important:</strong> Please remember your
                        password. If you forget it, you won't be able to recover
                        your encrypted note.
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 mt-6">
                <Button
                  onClick={handlePasswordSubmit}
                  disabled={!passwordInput.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {passwordAction === "encrypt"
                    ? "Encrypt Note"
                    : "Unlock Note"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPasswordDialog(false);
                    setPasswordInput("");
                    setShowPassword(false);
                  }}
                  className="px-6"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison function to prevent unnecessary re-renders
    return (
      prevProps.note.id === nextProps.note.id &&
      prevProps.note.starred === nextProps.note.starred &&
      prevProps.note.title === nextProps.note.title &&
      prevProps.note.content === nextProps.note.content &&
      prevProps.note.updatedAt === nextProps.note.updatedAt &&
      prevProps.note.metadata?.isEncrypted ===
        nextProps.note.metadata?.isEncrypted &&
      prevProps.note.metadata?.isLocked === nextProps.note.metadata?.isLocked
    );
  }
);
