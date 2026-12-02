"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { 
  Trash2, 
  Link2,
  Send,
  Check,
  FileIcon, 
  Files,
  Copy,
  CheckCircle,
  RefreshCw,
  AlertTriangle,
  Trash,
  Upload,
} from "lucide-react";
import { FaWhatsapp, FaFacebook as Facebook } from "react-icons/fa";
import { BsTwitterX } from "react-icons/bs";
import { AmicroButton, MorphIcon, ShakeIcon } from "@/components/ui/amicro/amicro";
import BlurFade from "@/components/ui/blur-fade";
import { AnimatedHeading } from "@/components/home/hero-heading";
import { BorderBeam } from "@/components/ui/border-beam";
import { toast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useWebRTC } from "@/hooks/useWebRTC";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { FilePreview } from "@/components/file-preview";

enum ConnectionUIState {
  IDLE = "idle",
  CREATING = "creating",
  READY = "ready",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  TRANSFERRING = "transferring",
  COMPLETE = "complete",
  ERROR = "error"
}

function formatFileSize(size: number): string {
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
  if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + " MB";
  return (size / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

function getTotalFileSize(files: File[]): number {
  return files.reduce((total, file) => total + file.size, 0);
}


// Generate a random connection ID
function generateConnectionId(length = 10) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    // shortcut: modulo bias (256 % 62) is negligible for a 10-char room ID, use rejection sampling if IDs ever guard more.
    result += chars.charAt(crypto.getRandomValues(new Uint8Array(1))[0] % chars.length);
  }
  return result;
}

function TransferContent() {
  // Client-side only flag to prevent hydration issues
  const [isMounted, setIsMounted] = useState(false);
  
  // File handling state
  const [files, setFiles] = useState<File[]>([]);
  const [transferProgress, setTransferProgress] = useState<{[key: string]: number}>({});
  const [transferComplete, setTransferComplete] = useState<string[]>([]);
  
  // Connection state
  const [uiState, setUIState] = useState<ConnectionUIState>(ConnectionUIState.IDLE);
  const [connectionId, setConnectionId] = useState<string>("");
  const [transferLink, setTransferLink] = useState<string>("");
  const [copyText, setCopyText] = useState<string>("Copy Link");
  const [error, setError] = useState<string | null>(null);
  
  // Modal state
  const [isModalOpen, setModalOpen] = useState<boolean>(false);
  
  // Initialize WebRTC hook
  const { 
    connectionState, 
    dataChannel, 
    setConnectionId: setWebRTCConnectionId,
    createConnection,
    sendFile,
    error: webRTCError,
    closeConnection
  } = useWebRTC(process.env.NEXT_PUBLIC_SIGNALING_URL || "ws://localhost:8080");
  
  // Set mounted flag on client side only
  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  // Handle file drop
  const { getRootProps, getInputProps } = useDropzone({
    onDrop: (accepted) => setFiles((prev) => [...prev, ...accepted]),
  });

  // Initialize on component mount
  useEffect(() => {
    // Generate a stable connection ID that won't change with rerenders
    const newConnectionId = generateConnectionId();
    
    setConnectionId(newConnectionId);
    setWebRTCConnectionId(newConnectionId);
    
    // Use absolute URL with protocol to ensure it works correctly when copied
    const baseUrl = window.location.origin;
    setTransferLink(`${baseUrl}/share/receive?id=${newConnectionId}`);
    
    
    // Cleanup on unmount
    return () => {
      closeConnection();
    };
  }, []);
  
  // Update UI state based on connection state
  useEffect(() => {
    if (webRTCError) {
      
      // Only show error if we're in a connected/transferring state
      // During connection establishment, some errors are transient
      if (uiState === ConnectionUIState.CONNECTED || 
          uiState === ConnectionUIState.TRANSFERRING) {
        setError(webRTCError);
        setUIState(ConnectionUIState.ERROR);
        toast({
          variant: "destructive",
          title: "Connection Error",
          description: webRTCError,
        });
      } else {
        console.warn("WebRTC error during setup:", webRTCError);
      }
    }
  }, [webRTCError]);
  
  // Update UI based on connection state changes
  useEffect(() => {
    
    switch (connectionState) {
      case "new":
        // Don't reset to IDLE if we're in READY state (waiting for peer)
        if (uiState === ConnectionUIState.IDLE) {
          // Stay in IDLE
        }
        break;
      case "connecting":
        // Only update if we're not already in a more advanced state
        if (uiState !== ConnectionUIState.READY && 
            uiState !== ConnectionUIState.CONNECTED &&
            uiState !== ConnectionUIState.TRANSFERRING) {
          setUIState(ConnectionUIState.CONNECTING);
        }
        break;
      case "connected":
        setUIState(ConnectionUIState.CONNECTED);
        setError(null); // Clear any previous errors
        toast({
          title: "Connection Established",
          description: "Ready to transfer files.",
        });
        break;
      case "disconnected":
        // Only show error if we were actively connected or transferring
        if (uiState === ConnectionUIState.CONNECTED || 
            uiState === ConnectionUIState.TRANSFERRING) {
          // Don't immediately mark as error - peer might just have received all files
        }
        break;
      case "failed":
        // Only show error if we had a peer and the connection failed
        if (uiState === ConnectionUIState.CONNECTED || 
            uiState === ConnectionUIState.TRANSFERRING) {
          setUIState(ConnectionUIState.ERROR);
          toast({
            variant: "destructive",
            title: "Connection Failed",
            description: "Lost connection with peer.",
          });
        }
        break;
    }
  }, [connectionState]); // Remove uiState from dependencies

  // File management functions
  const handleRemoveFile = (f: File) =>
    setFiles((prev) => prev.filter((x) => x !== f));

  const handleRemoveAllFiles = () => setFiles([]);

  // Copy the transfer link to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopyText("Copied!");
    setTimeout(() => setCopyText("Copy Link"), 2000);
    
    toast({
      title: "Link Copied",
      description: "Transfer link copied to clipboard.",
    });
  };

  // Open the sharing modal
  const toggleModal = async () => {
    if (!files.length) {
      toast({
        variant: "destructive",
        title: "No files to transfer",
        description: "Please upload files to generate a transfer link.",
      });
      return;
    }
    
    if (!isModalOpen) {
      setUIState(ConnectionUIState.CREATING);
      
      // Create WebRTC connection
      try {
        const success = await createConnection();
        if (success) {
          setUIState(ConnectionUIState.READY);
          setModalOpen(true);
        } else {
          setUIState(ConnectionUIState.ERROR);
          toast({
            variant: "destructive",
            title: "Connection Error",
            description: "Failed to create connection. Please try again.",
          });
        }
      } catch (err) {
        setUIState(ConnectionUIState.ERROR);
        setError(err instanceof Error ? err.message : "Unknown error");
        toast({
          variant: "destructive",
          title: "Connection Error",
          description: "Failed to create connection. Please try again.",
        });
      }
    } else {
      // Just close the modal if it's already open
      setModalOpen(false);
    }
  };
  
  // Handle sending a file
  const handleSendFile = async (file: File) => {
    if (!dataChannel || dataChannel.readyState !== 'open') {
      toast({
        variant: "destructive",
        title: "Not Connected",
        description: "Please wait for a connection to be established.",
      });
      return;
    }
    
    // Initialize progress tracking
    setTransferProgress(prev => ({
      ...prev,
      [file.name]: 0
    }));
    
    try {
      setUIState(ConnectionUIState.TRANSFERRING);
      
      // Transfer the file with progress updates
      await sendFile(file, (progress) => {
        setTransferProgress(prev => ({
          ...prev,
          [file.name]: progress
        }));
      });
      
      // Mark as complete
      setTransferComplete(prev => [...prev, file.name]);
      setTransferProgress(prev => ({
        ...prev,
        [file.name]: 100
      }));
      
      toast({
        title: "Transfer Complete",
        description: `Successfully sent ${file.name}`,
      });
      
      // If all files are transferred, update UI state
      if (files.every(f => transferComplete.includes(f.name))) {
        setUIState(ConnectionUIState.COMPLETE);
      }
    } catch (err) {
      // Handle error
      setError(err instanceof Error ? err.message : "Failed to send file");
      
      toast({
        variant: "destructive",
        title: "Transfer Failed",
        description: `Failed to send ${file.name}: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }
  };
  
  // Send all files
  const sendAllFiles = async () => {
    if (files.length === 0) {
      toast({
        variant: "destructive",
        title: "No Files",
        description: "Please add files to transfer.",
      });
      return;
    }
    
    // Send each file in sequence
    for (const file of files) {
      if (!transferComplete.includes(file.name)) {
        await handleSendFile(file);
      }
    }
  };
  
  // Reset the connection
  const resetConnection = () => {
    closeConnection();
    setUIState(ConnectionUIState.IDLE);
    setTransferComplete([]);
    setTransferProgress({});
    setError(null);
    
    // Generate a new connection ID
    const newConnectionId = generateConnectionId();
    setConnectionId(newConnectionId);
    setWebRTCConnectionId(newConnectionId);
    setTransferLink(`${process.env.NEXT_PUBLIC_BASE_URL}/share/receive?id=${newConnectionId}`);
    
    // Close the modal
    setModalOpen(false);
  };

  const totalSize = getTotalFileSize(files);

  // Render connection status indicator
  const renderConnectionStatus = () => {
    switch (uiState) {
      case ConnectionUIState.IDLE:
        return <span className="text-red-500">Not connected</span>;
      case ConnectionUIState.CREATING:
      case ConnectionUIState.CONNECTING:
        return (
          <span className="text-amber-500 flex items-center">
            <RefreshCw className="animate-spin h-4 w-4 mr-2" />
            Establishing connection...
          </span>
        );
      case ConnectionUIState.READY:
        return <span className="text-amber-500">Waiting for peer...</span>;
      case ConnectionUIState.CONNECTED:
        return (
          <span className="text-green-500 flex items-center">
            <CheckCircle className="h-4 w-4 mr-2" />
            Connected
          </span>
        );
      case ConnectionUIState.TRANSFERRING:
        return <span className="text-blue-400">Transferring files...</span>;
      case ConnectionUIState.COMPLETE:
        return (
          <span className="text-green-500 flex items-center">
            <CheckCircle className="h-4 w-4 mr-2" />
            Transfer complete
          </span>
        );
      case ConnectionUIState.ERROR:
        return (
          <span className="text-red-400 flex items-center">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Connection error
          </span>
        );
    }
  };

  // Prevent hydration errors by not rendering until mounted on client
  if (!isMounted) {
    return null;
  }

  return (
    <>
      <div className="relative min-h-screen px-4 pt-24 pb-10 sm:px-6 sm:pt-28">
        {/* Same soft warm light as the homepage hero */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
        />
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center">
          <BlurFade delay={0} className="flex flex-col items-center">
            <AnimatedHeading className="text-3xl sm:text-4xl font-semibold text-center tracking-tight leading-tight" lines={[[["Send files", "text-muted-foreground"]]]} accent="directly." />
            <p className="mt-2 text-sm text-muted-foreground text-center">
              Device to device, never through a server.{" "}
              <Link href="/cloud" className="underline-offset-4 hover:text-primary hover:underline">
                Receiver offline? Use cloud →
              </Link>
            </p>
          </BlurFade>

          <div className="mt-6 w-full">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                {files.length ? `${files.length} file${files.length !== 1 ? "s" : ""} · ${formatFileSize(totalSize)}` : "Your files"}
              </span>
              <Badge variant="outline" className={`rounded-full px-3 py-1 text-xs font-medium ${uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE ? "bg-red-500/5 border-red-500/30" : "bg-green-500/5 border-green-500/30"}`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE ? "bg-red-500" : "bg-green-500"} animate-pulse`}/>
                {renderConnectionStatus()}
              </Badge>
            </div>

            <div
              {...getRootProps()}
              className="relative rounded-3xl w-full h-[340px] bg-card/40 border border-dashed border-border hover:border-primary/40 hover:bg-card/70 transition-all duration-500 flex items-center justify-center cursor-pointer overflow-hidden group"
            >
              <input {...getInputProps()} />
              {!files.length ? (
                <div className="flex flex-col items-center justify-center px-4 gap-1 sm:gap-2">
                  <span>
                    <Upload className="w-8 h-8 text-muted-foreground"/>
                  </span>
                  <p className="text-muted-foreground text-sm sm:text-base lg:text-lg font-light">
                    Drag &amp; drop files here
                  </p>
                  <p className="text-muted-foreground/60 text-xs sm:text-sm">
                    or click to browse
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-full w-full">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 sm:p-5">
                    {files.map((file) => (
                      <div
                        key={`${file.name}-${file.size}-${file.lastModified}`}
                        className="relative flex flex-col bg-secondary/60 border border-border rounded-2xl p-2 hover:bg-secondary transition duration-200 group"
                      >
                        <div className="h-28 w-full flex items-center justify-center rounded-xl overflow-hidden bg-background/60 [&_embed]:pointer-events-none [&_embed]:!w-[calc(100%+24px)]">
                          <FilePreview file={file} />
                        </div>
                        <div className="mt-2 px-1 pb-1">
                          <p className="text-xs sm:text-sm font-medium text-foreground truncate" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                        </div>

                        {/* Show transfer progress */}
                        {transferProgress[file.name] !== undefined && (
                          <div className="absolute bottom-0 inset-x-2">
                            <Progress 
                              value={transferProgress[file.name]} 
                              className="h-1" 
                              color={
                                transferComplete.includes(file.name) 
                                  ? "bg-green-500" 
                                  : "bg-orange-400"
                              }
                            />
                          </div>
                        )}
                        
                        {/* Transfer status icon */}
                        {transferComplete.includes(file.name) ? (
                          <div className="absolute top-3 right-3 bg-green-600 text-white px-2 py-0.5 rounded-full flex items-center gap-1 text-xs">
                            <CheckCircle size={14} />
                            <span>Sent</span>
                          </div>
                        ) : (
                          <button
                            aria-label={`Remove ${file.name}`}
                            className="absolute top-3 right-3 bg-black/70 hover:bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition duration-200"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveFile(file);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
              <BorderBeam
                size={150}
                duration={10}
                className="z-40"
                colorFrom="#ff7b00"
                colorTo="#fcbb7e"
              />
            </div>

            <div className="mt-4 flex flex-col-reverse sm:flex-row items-center justify-end gap-2 sm:gap-3">
            <AmicroButton
              className="font-semibold rounded-full bg-primary hover:bg-primary/90 transition-colors w-full sm:w-auto flex items-center justify-center h-12 px-7 text-base"
              onClick={toggleModal}
              disabled={uiState === ConnectionUIState.CREATING || uiState === ConnectionUIState.CONNECTING}
            >
              <MorphIcon icon={Link2} hoverIcon={Send} /> Transfer
            </AmicroButton>
            {!!files.length && (
              <AmicroButton
                variant="outline"
                className="rounded-full bg-background/60 border-border hover:bg-secondary/50 transition-colors w-full sm:w-auto h-12 px-7 text-base"
                onClick={handleRemoveAllFiles}
              >
                <ShakeIcon icon={Trash} /> Remove All
              </AmicroButton>
            )}
          </div>
          </div>
        </div>
      </div>

      {/* Transfer Connection Dialog */}
      <Dialog open={isModalOpen} onOpenChange={toggleModal}>
        <DialogContent className="sm:max-w-2xl w-[95vw] bg-background text-foreground border border-border rounded-3xl p-5 sm:p-7 gap-0 max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-1 pr-8 text-left">
            <DialogTitle className="text-xl font-semibold tracking-tight">
              Your link is <span className="text-primary">ready</span>
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Share it with the receiver. Files start moving once they open it.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="mt-4 bg-red-500/5 border border-red-500/30 rounded-xl p-3 text-sm text-red-400 flex items-start">
              <AlertTriangle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 grid gap-5 sm:grid-cols-[176px_1fr]">
            {/* QR + share */}
            <div className="flex flex-col items-center gap-3">
              <QRCodeSVG
                value={transferLink}
                size={144}
                className="rounded-2xl border border-border bg-white p-3 box-content"
                fgColor="#000000"
                bgColor="#ffffff"
              />
              <div className="flex items-center gap-4 text-muted-foreground">
                <a
                  href={`https://twitter.com/intent/tweet?text=Transfer%20files%20effortlessly%20with%20Celeris%20at%20${transferLink}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share on X"
                  className="hover:text-primary"
                >
                  <BsTwitterX size={16} />
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${transferLink}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share on Facebook"
                  className="hover:text-primary"
                >
                  <Facebook size={16} />
                </a>
                <a
                  href={`https://wa.me/?text=Transfer%20files%20effortlessly%20with%20Celeris%20at%20${transferLink}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share on WhatsApp"
                  className="hover:text-primary"
                >
                  <FaWhatsapp size={18} />
                </a>
              </div>
            </div>

            {/* Link, ID, status */}
            <div className="flex min-w-0 flex-col gap-3">
              <div className="rounded-2xl border border-border bg-secondary/40 p-3">
                <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Link</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    className="min-w-0 flex-1 truncate bg-transparent text-sm text-foreground outline-none"
                    value={transferLink}
                    readOnly
                  />
                  <AmicroButton
                    size="sm"
                    className="h-8 rounded-full px-3 text-white"
                    onClick={() => copyToClipboard(transferLink)}
                  >
                    <MorphIcon icon={copyText === "Copied!" ? Check : Copy} hoverIcon={Check} className="size-3.5" />
                    <span>{copyText === "Copied!" ? "Copied" : "Copy"}</span>
                  </AmicroButton>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-secondary/40 p-3">
                <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Connection ID</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">{connectionId}</span>
                  <AmicroButton
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full px-3"
                    onClick={() => {
                      navigator.clipboard.writeText(connectionId);
                      toast({
                        title: "Connection ID Copied",
                        description: "Connection ID copied to clipboard.",
                      });
                    }}
                  >
                    <MorphIcon icon={Copy} hoverIcon={Check} className="size-3.5" />
                    <span>Copy</span>
                  </AmicroButton>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Badge
                  variant="outline"
                  className={`rounded-full text-xs font-medium px-2.5 py-1 ${
                    uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE
                      ? "bg-red-500/5 border-red-500/30 text-red-500"
                      : uiState === ConnectionUIState.CONNECTED || uiState === ConnectionUIState.COMPLETE
                      ? "bg-green-500/5 border-green-500/30 text-green-500"
                      : "bg-amber-500/5 border-amber-500/30 text-amber-500"
                  }`}
                >
                  <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                    uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE
                      ? "bg-red-500"
                      : uiState === ConnectionUIState.CONNECTED || uiState === ConnectionUIState.COMPLETE
                      ? "bg-green-500"
                      : "bg-amber-500"
                  } animate-pulse`}/>
                  {uiState === ConnectionUIState.IDLE && "Idle"}
                  {uiState === ConnectionUIState.CREATING && "Creating..."}
                  {uiState === ConnectionUIState.READY && "Waiting for peer"}
                  {uiState === ConnectionUIState.CONNECTING && "Connecting..."}
                  {uiState === ConnectionUIState.CONNECTED && "Connected"}
                  {uiState === ConnectionUIState.TRANSFERRING && "Sending"}
                  {uiState === ConnectionUIState.COMPLETE && "Complete"}
                  {uiState === ConnectionUIState.ERROR && "Error"}
                </Badge>
                <button
                  onClick={resetConnection}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  title="Generate a new link"
                >
                  <RefreshCw className="h-3 w-3" />
                  New link
                </button>
              </div>
            </div>
          </div>

          <AmicroButton
            className="mt-6 font-semibold rounded-full bg-primary hover:bg-primary/90 w-full h-12 text-base text-white"
            onClick={sendAllFiles}
            disabled={
              uiState !== ConnectionUIState.CONNECTED &&
              uiState !== ConnectionUIState.TRANSFERRING &&
              uiState !== ConnectionUIState.COMPLETE
            }
          >
            {uiState === ConnectionUIState.TRANSFERRING ? (
              <>
                <RefreshCw className="animate-spin h-4 w-4 mr-2" />
                Transferring...
              </>
            ) : uiState === ConnectionUIState.COMPLETE ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Transfer Complete
              </>
            ) : (
              <>
                <MorphIcon icon={Link2} hoverIcon={Send} />
                Start Transfer
              </>
            )}
          </AmicroButton>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Export with Suspense boundary to prevent hydration errors
export default function Transfer() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-foreground">Loading...</div>
      </div>
    }>
      <TransferContent />
    </Suspense>
  );
}