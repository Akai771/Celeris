"use client";

import React, {
  useState,
  useEffect,
  useRef,
  Suspense,
  ChangeEvent,
  useCallback,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Download,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Upload,
  FileIcon,
  LinkIcon,
  ScanLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import BlurFade from "@/components/ui/blur-fade";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from "@/components/ui/table";
import { BorderBeam } from "@/components/ui/border-beam";
import { toast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FileReceiver } from "@/lib/transferFile";
import { useWebRTC } from "@/hooks/useWebRTC";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

// Define connection states for UI feedback
enum ConnectionUIState {
  IDLE = "idle",
  JOINING = "joining",
  WAITING = "waiting",
  CONNECTED = "connected",
  RECEIVING = "receiving",
  COMPLETE = "complete",
  ERROR = "error",
}

// Format file size for display
function formatFileSize(size: number): string {
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
  if (size < 1024 * 1024 * 1024)
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  return (size / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

function ReceiveContent() {
  // Router and navigation
  const router = useRouter();
  const searchParams = useSearchParams();

  // Client-side only flag to prevent hydration issues
  const [isMounted, setIsMounted] = useState(false);

  // Connection state
  const [uiState, setUIState] = useState<ConnectionUIState>(
    ConnectionUIState.IDLE,
  );
  const [connectionIdInput, setConnectionIdInput] = useState<string>("");
  const [connectionId, setConnectionId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // File state
  const [receivedFiles, setReceivedFiles] = useState<File[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<{
    [key: string]: number;
  }>({});
  const fileReceiverRef = useRef<FileReceiver | null>(null);

  // Dialog state
  const [isConnectDialogOpen, setConnectDialogOpen] = useState<boolean>(false);

  // QR Scanner state
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const qrScannerRef = useRef<any>(null);

  // Ref to prevent multiple connection attempts
  const hasInitialized = useRef<boolean>(false);

  // WebRTC hook
  const {
    connectionState,
    dataChannel,
    error: webRTCError,
    setConnectionId: setWebRTCConnectionId,
    joinConnection,
    closeConnection,
  } = useWebRTC(process.env.NEXT_PUBLIC_SIGNALING_URL || "ws://localhost:8080");

  // Set mounted flag on client side only
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Initialize from URL parameter - only run once
  useEffect(() => {
    // Prevent multiple initializations
    if (hasInitialized.current) {
      return;
    }

    const id = searchParams.get("id");

    if (id && id.trim() !== "") {
      hasInitialized.current = true;
      setConnectionId(id);
      setConnectionIdInput(id);
      setWebRTCConnectionId(id);
      setUIState(ConnectionUIState.JOINING);

      // Use a longer delay to ensure everything is set up
      setTimeout(async () => {
        try {
          const success = await joinConnection();
          if (success) {
            setUIState(ConnectionUIState.WAITING);
          } else {
            setError("Failed to join connection");
            setUIState(ConnectionUIState.ERROR);
          }
        } catch (err) {
          console.error("Error joining connection:", err);
          setError(err instanceof Error ? err.message : "Unknown error");
          setUIState(ConnectionUIState.ERROR);
        }
      }, 100);
    }
  }, [searchParams, setWebRTCConnectionId, joinConnection]);

  // Watch for WebRTC errors - but only show error if it's a real problem
  useEffect(() => {
    if (webRTCError) {
      // Only show error if we're not in the middle of connecting or already connected
      // Some "errors" during connection establishment are transient
      if (
        uiState === ConnectionUIState.CONNECTED ||
        uiState === ConnectionUIState.RECEIVING
      ) {
        setError(webRTCError);
        setUIState(ConnectionUIState.ERROR);

        toast({
          variant: "destructive",
          title: "Connection Error",
          description: webRTCError,
        });
      } else {
        // Log the error but don't show it to user during connection establishment
        console.warn("WebRTC error during connection:", webRTCError);
      }
    }
  }, [webRTCError]);

  // Initialize the file receiver when data channel is ready
  useEffect(() => {
    if (dataChannel) {
      // Always create a fresh file receiver when data channel changes
      fileReceiverRef.current = new FileReceiver(
        // Progress callback
        (progress) => {
          const fileInfo = fileReceiverRef.current?.fileInfo;
          if (fileInfo?.name) {
            setDownloadProgress((prev: Record<string, number>) => ({
              ...prev,
              [fileInfo.name]: progress,
            }));
          }
        },
        // File complete callback
        (file: File) => {
          // Add to received files
          setReceivedFiles((prev: File[]) => [...prev, file]);

          toast({
            title: "File Received",
            description: `Successfully received ${file.name}`,
          });
        },
      );

      // Set up data channel message handler
      dataChannel.onmessage = (event: MessageEvent) => {
        // Set UI state to receiving when data starts coming in
        setUIState(ConnectionUIState.RECEIVING);

        // Process the message
        if (fileReceiverRef.current) {
          fileReceiverRef.current.processMessage(event.data);
        }
      };

      // Also handle data channel state changes
      dataChannel.onopen = () => {
        setUIState(ConnectionUIState.CONNECTED);
      };

      dataChannel.onclose = () => {
        if (receivedFiles.length > 0) {
          setUIState(ConnectionUIState.COMPLETE);
        }
      };
    }

    return () => {
      // Cleanup when dataChannel changes or component unmounts
      if (fileReceiverRef.current) {
        fileReceiverRef.current.reset();
      }
    };
  }, [dataChannel]);

  // Update UI based on connection state changes
  useEffect(() => {
    switch (connectionState) {
      case "new":
        // Don't reset to IDLE if we're already in a more advanced state
        if (uiState === ConnectionUIState.IDLE) {
          // Stay in IDLE
        }
        break;
      case "connecting":
        setUIState(ConnectionUIState.JOINING);
        break;
      case "connected":
        setUIState(ConnectionUIState.CONNECTED);
        setError(null); // Clear any previous errors

        toast({
          title: "Connection Established",
          description: "Ready to receive files.",
        });
        break;
      case "disconnected":
        // Only show error if we were previously connected or receiving
        if (
          uiState === ConnectionUIState.CONNECTED ||
          uiState === ConnectionUIState.RECEIVING
        ) {
          if (receivedFiles.length > 0) {
            setUIState(ConnectionUIState.COMPLETE);
          } else {
            // Peer disconnected before sending files
          }
        }
        break;
      case "failed":
        // Only show error if we were actively connected or had gone past initial joining
        // During initial connection, 'failed' might be temporary
        if (
          uiState === ConnectionUIState.CONNECTED ||
          uiState === ConnectionUIState.RECEIVING
        ) {
          setUIState(ConnectionUIState.ERROR);
          toast({
            variant: "destructive",
            title: "Connection Failed",
            description: "Lost connection with peer.",
          });
        }
        break;
    }
  }, [connectionState]); // Remove uiState from dependencies to prevent cascading updates

  // Handle connecting to a peer (manual button click)
  const handleConnect = async (id?: string) => {
    const connId = id || connectionIdInput;

    if (!connId.trim()) {
      toast({
        variant: "destructive",
        title: "No Connection ID",
        description: "Please enter a connection ID or use a valid link.",
      });
      return;
    }

    // Prevent double connection attempts
    if (
      hasInitialized.current &&
      uiState !== ConnectionUIState.ERROR &&
      uiState !== ConnectionUIState.IDLE
    ) {
      return;
    }

    hasInitialized.current = true;

    try {
      setUIState(ConnectionUIState.JOINING);
      setConnectionId(connId);
      setWebRTCConnectionId(connId);
      setConnectDialogOpen(false);

      // Join the WebRTC connection
      const success = await joinConnection();

      if (success) {
        setUIState(ConnectionUIState.WAITING);
      } else {
        throw new Error("Failed to join connection");
      }
    } catch (err) {
      setUIState(ConnectionUIState.ERROR);
      setError(err instanceof Error ? err.message : "Unknown error");
      hasInitialized.current = false; // Allow retry

      toast({
        variant: "destructive",
        title: "Connection Error",
        description:
          "Failed to connect. Please check the connection ID and try again.",
      });
    }
  };

  // Disconnect from current session
  const handleDisconnect = () => {
    closeConnection();
    fileReceiverRef.current?.reset();

    // If no files were received, reset completely
    if (receivedFiles.length === 0) {
      setUIState(ConnectionUIState.IDLE);
      setConnectionId("");
      setConnectionIdInput("");
      router.push("/share/receive");
    } else {
      setUIState(ConnectionUIState.COMPLETE);
    }
  };

  // Save a received file to disk
  const saveFile = (file: File) => {
    // Create a URL for the file
    const url = URL.createObjectURL(file);

    // Create a download link
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;

    // Trigger the download
    document.body.appendChild(a);
    a.click();

    // Clean up
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Download Started",
      description: `Saving ${file.name} to your device`,
    });
  };

  // Save all received files
  const saveAllFiles = () => {
    if (receivedFiles.length === 0) {
      toast({
        variant: "destructive",
        title: "No Files",
        description: "No files have been received yet.",
      });
      return;
    }

    // Save each file
    receivedFiles.forEach((file: File) => saveFile(file));
  };

  // Start a new session
  const startNewSession = () => {
    closeConnection();
    fileReceiverRef.current?.reset();
    setUIState(ConnectionUIState.IDLE);
    setConnectionId("");
    setConnectionIdInput("");
    setReceivedFiles([]);
    setDownloadProgress({});
    setError(null);
    router.push("/share/receive");
  };

  const stopScanner = useCallback(() => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      qrScannerRef.current.destroy();
      qrScannerRef.current = null;
    }
    setIsScanning(false);
    setScannerError(null);
  }, []);

  const startScanner = useCallback(async () => {
    if (!videoRef.current) return;

    setScannerError(null);

    try {
      const QrScanner = (await import("qr-scanner")).default;

      const hasCamera = await QrScanner.hasCamera();
      if (!hasCamera) {
        setScannerError("No camera found on this device.");
        return;
      }

      const scanner = new QrScanner(
        videoRef.current,
        (result: { data: string }) => {
          const scannedData = result.data;
          let extractedId = scannedData;

          // Extract ID from URL if it's a link
          if (scannedData.includes("?id=")) {
            try {
              const url = new URL(scannedData);
              const id = url.searchParams.get("id");
              if (id) extractedId = id;
            } catch {}
          }

          if (extractedId.trim()) {
            stopScanner();
            setConnectionIdInput(extractedId);
            setConnectDialogOpen(false);
            handleConnect(extractedId);
          }
        },
        {
          returnDetailedScanResult: true,
          highlightScanRegion: true,
          highlightCodeOutline: true,
        },
      );

      qrScannerRef.current = scanner;
      await scanner.start();
      setIsScanning(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      let userMessage = "Failed to start camera. Please check permissions.";

      if (
        message.toLowerCase().includes("not found") ||
        message.toLowerCase().includes("no camera")
      ) {
        userMessage =
          "No camera found. Make sure your device has a camera connected.";
      } else if (
        message.toLowerCase().includes("permission") ||
        message.toLowerCase().includes("not allowed") ||
        message.toLowerCase().includes("denied")
      ) {
        userMessage =
          "Camera access denied. Please allow camera permissions and try again.";
      } else if (
        message.toLowerCase().includes("secure") ||
        message.toLowerCase().includes("https")
      ) {
        userMessage = "Camera requires a secure (HTTPS) connection.";
      }

      setScannerError(userMessage);
      setIsScanning(false);
    }
  }, [stopScanner, handleConnect]);

  // Cleanup scanner when dialog closes
  useEffect(() => {
    if (!isConnectDialogOpen) {
      stopScanner();
    }
  }, [isConnectDialogOpen, stopScanner]);

  // Render connection status indicator
  const renderConnectionStatus = () => {
    switch (uiState) {
      case ConnectionUIState.IDLE:
        return <span className="text-red-500">Not connected</span>;
      case ConnectionUIState.JOINING:
      case ConnectionUIState.WAITING:
        return (
          <span className="text-yellow-400 flex items-center">
            <RefreshCw className="animate-spin h-4 w-4 mr-2" />
            {uiState === ConnectionUIState.JOINING
              ? "Joining connection..."
              : "Waiting for files..."}
          </span>
        );
      case ConnectionUIState.CONNECTED:
        return (
          <span className="text-green-500 flex items-center">
            <CheckCircle className="h-4 w-4 mr-2" />
            Connected
          </span>
        );
      case ConnectionUIState.RECEIVING:
        return <span className="text-blue-400">Receiving files...</span>;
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
            <h1 className="text-3xl sm:text-4xl font-semibold text-center tracking-tight leading-tight">
              <span className="text-muted-foreground">Receive files </span>
              <span className="text-primary">directly.</span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground text-center">
              Enter a connection ID or paste the sender&apos;s link.
            </p>
          </BlurFade>

          <div className="mt-6 w-full">
            {/* Connection status indicator */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                {(uiState === ConnectionUIState.CONNECTED ||
                  uiState === ConnectionUIState.RECEIVING ||
                  uiState === ConnectionUIState.COMPLETE) &&
                connectionId ? (
                  <>
                    ID <span className="font-mono normal-case tracking-normal text-primary">{connectionId}</span>
                  </>
                ) : receivedFiles.length ? (
                  `${receivedFiles.length} file${receivedFiles.length !== 1 ? "s" : ""}`
                ) : (
                  "Incoming files"
                )}
              </span>
              <Badge
                variant="outline"
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-300 ${uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE ? "bg-red-500/5 border-red-500/30" : "bg-green-500/5 border-green-500/30"}`}
              >
                <div
                  className={`w-2 h-2 rounded-full mr-2 ${uiState === ConnectionUIState.ERROR || uiState === ConnectionUIState.IDLE ? "bg-red-500" : "bg-green-500"} animate-pulse`}
                />
                {renderConnectionStatus()}
              </Badge>
            </div>
            <div className="relative flex flex-col items-center justify-center px-4 sm:px-6 rounded-3xl w-full h-[340px] bg-card/40 border border-dashed border-border transition-all duration-500 overflow-hidden">
              {receivedFiles.length > 0 ? (
                <ScrollArea className="w-full h-full">
                  {" "}
                  {/* Active transfer progress bar */}
                  {uiState === ConnectionUIState.RECEIVING &&
                    fileReceiverRef.current?.fileInfo &&
                    (() => {
                      const currentFile = fileReceiverRef.current.fileInfo;
                      const progress = currentFile
                        ? (downloadProgress[currentFile.name] ?? 0)
                        : 0;
                      return (
                        <div className="w-full px-1 py-3 border-b border-border/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Download className="h-4 w-4 text-primary animate-bounce" />
                            <span className="text-xs sm:text-sm font-medium text-primary truncate max-w-[200px] sm:max-w-[300px]">
                              {currentFile?.name}
                            </span>
                            <span className="ml-auto text-xs text-muted-foreground font-mono">
                              {progress}%
                            </span>
                          </div>
                          <Progress value={progress} className="h-2 w-full" />
                          <p className="text-[10px] sm:text-xs text-muted-foreground mt-1.5">
                            Receiving
                            {currentFile?.size
                              ? ` — ${formatFileSize(currentFile.size)}`
                              : ""}
                          </p>
                        </div>
                      );
                    })()}
                  <Table className="w-full">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-[50%] sm:w-[60%] text-xs sm:text-sm">
                          File Name
                        </TableHead>
                        <TableHead className="hidden sm:table-cell w-[20%] text-xs sm:text-sm">
                          Size
                        </TableHead>
                        <TableHead className="w-[50%] sm:w-[20%] text-right text-xs sm:text-sm">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receivedFiles.map((file: File, index: number) => (
                        <TableRow key={index} className="border-border hover:bg-secondary/50">
                          <TableCell className="font-medium text-foreground">
                            <div className="flex flex-col">
                              <span className="truncate max-w-[100px] sm:max-w-[150px] md:max-w-none text-xs sm:text-sm">
                                {file.name}
                              </span>
                              <span className="text-[10px] sm:text-xs text-muted-foreground sm:hidden">
                                {formatFileSize(file.size)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-[10px] sm:text-xs text-muted-foreground">
                            {formatFileSize(file.size)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="flex items-center gap-1 rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary h-8 px-3"
                              onClick={() => saveFile(file)}
                            >
                              <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                              <span className="text-xs sm:text-sm hidden sm:inline font-medium">
                                Save
                              </span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center h-full">
                  {uiState === ConnectionUIState.IDLE ? (
                    <div className="flex flex-col items-center justify-center gap-2 px-3 sm:px-4">
                      <FileIcon className="w-8 h-8 text-muted-foreground mx-auto" />
                      <p className="text-sm sm:text-base font-light text-muted-foreground leading-relaxed">
                        No files received yet
                      </p>
                      <span className="text-muted-foreground/60 text-xs sm:text-sm">
                        Connect to start receiving files
                      </span>
                    </div>
                  ) : uiState === ConnectionUIState.RECEIVING ? (
                    <div className="flex flex-col items-center justify-center gap-4 px-4 sm:px-8 w-full max-w-md">
                      <Download className="w-10 h-10 sm:w-12 sm:h-12 text-primary animate-bounce" />
                      <p className="text-base sm:text-lg lg:text-xl text-primary font-semibold">
                        Receiving file...
                      </p>
                      {fileReceiverRef.current?.fileInfo &&
                        (() => {
                          const currentFile =
                            fileReceiverRef.current!.fileInfo!;
                          const progress =
                            downloadProgress[currentFile.name] ?? 0;
                          return (
                            <div className="w-full space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs sm:text-sm text-foreground font-medium truncate max-w-[180px] sm:max-w-[260px]">
                                  {currentFile.name}
                                </span>
                                <span className="text-xs sm:text-sm text-muted-foreground font-mono">
                                  {progress}%
                                </span>
                              </div>
                              <Progress
                                value={progress}
                                className="h-3 w-full"
                              />
                              <p className="text-xs text-muted-foreground text-center">
                                {formatFileSize(
                                  Math.round(
                                    (currentFile.size * progress) / 100,
                                  ),
                                )}{" "}
                                of {formatFileSize(currentFile.size)}
                              </p>
                            </div>
                          );
                        })()}
                    </div>
                  ) : uiState === ConnectionUIState.JOINING ||
                    uiState === ConnectionUIState.WAITING ? (
                    <div className="text-center px-3 sm:px-4">
                      <RefreshCw className="w-8 h-8 text-primary mx-auto mb-3 animate-spin" />
                      <p className="text-base text-foreground mb-1 font-medium">
                        {uiState === ConnectionUIState.JOINING
                          ? "Joining connection..."
                          : "Waiting for sender..."}
                      </p>
                      <p className="text-muted-foreground text-sm sm:text-base break-all leading-relaxed">
                        Connection ID: {connectionId}
                      </p>
                    </div>
                  ) : uiState === ConnectionUIState.ERROR ? (
                    <div className="text-center px-3 sm:px-4">
                      <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-3" />
                      <p className="text-base text-red-400 mb-1 font-medium">
                        Connection Error
                      </p>
                      <p className="text-muted-foreground text-sm mb-5 leading-relaxed">
                        {error ||
                          "Failed to establish connection. Please try again."}
                      </p>
                      <Button
                        className="font-semibold rounded-full bg-primary hover:bg-primary/90 w-full sm:w-auto h-11 px-6"
                        onClick={startNewSession}
                      >
                        <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                        Try Again
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center px-3 sm:px-4">
                      <Upload className="w-8 h-8 text-primary mx-auto mb-3" />
                      <p className="text-base text-foreground mb-1 font-medium">
                        Ready to receive files
                      </p>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        Waiting for sender to transfer files...
                      </p>
                    </div>
                  )}
                </div>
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
          {receivedFiles.length > 0 && (
            <Button
              className="font-semibold rounded-full bg-primary hover:bg-primary/90 w-full sm:w-auto flex items-center justify-center h-12 px-7 text-base"
              onClick={saveAllFiles}
            >
              <Download className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
              Download All
            </Button>
          )}

          {(uiState === ConnectionUIState.CONNECTED ||
            uiState === ConnectionUIState.RECEIVING ||
            uiState === ConnectionUIState.COMPLETE) && (
            <Button
              variant="outline"
              className="rounded-full bg-background/60 border-border text-red-500 hover:bg-red-500/10 hover:text-red-500 w-full sm:w-auto h-12 px-7 text-base"
              onClick={startNewSession}
            >
              Disconnect
            </Button>
          )}

          {(uiState === ConnectionUIState.IDLE ||
            uiState === ConnectionUIState.ERROR) && (
            <Button
              className="font-semibold rounded-full bg-primary hover:bg-primary/90 w-full sm:w-auto h-12 px-7 text-base"
              onClick={() => setConnectDialogOpen(true)}
            >
              <LinkIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
              Connect
            </Button>
          )}
        </div>
          </div>
        </div>
      </div>

      {/* Connection dialog */}
      <Dialog open={isConnectDialogOpen} onOpenChange={setConnectDialogOpen}>
        <DialogContent className="sm:max-w-md w-[95vw] bg-background text-foreground border border-border rounded-3xl p-5 sm:p-7 gap-0">
          <DialogHeader className="space-y-1 pr-8 text-left">
            <DialogTitle className="text-xl font-semibold tracking-tight">
              Join a <span className="text-primary">transfer</span>
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Paste the sender&apos;s link or ID, or scan their QR code.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Connection ID or full link"
                className="h-11 rounded-full bg-secondary/40 border-border px-4 text-foreground focus-visible:ring-primary flex-1"
                value={connectionIdInput}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const value = e.target.value;
                  if (value.includes("?id=")) {
                    try {
                      const url = new URL(value);
                      const id = url.searchParams.get("id");
                      if (id) {
                        setConnectionIdInput(id);
                        return;
                      }
                    } catch {}
                  }
                  setConnectionIdInput(value);
                }}
              />
              <Button
                variant="outline"
                size="icon"
                className={`h-11 w-11 shrink-0 rounded-full transition-all duration-300 ${
                  isScanning
                    ? "bg-primary text-white hover:bg-primary/80 border-primary"
                    : "hover:bg-primary/20 hover:border-primary"
                }`}
                onClick={() => (isScanning ? stopScanner() : startScanner())}
                title={isScanning ? "Stop scanner" : "Scan QR code"}
              >
                <ScanLine className="h-5 w-5" />
              </Button>
            </div>

            {/* QR Scanner Video */}
            <div
              className={`overflow-hidden rounded-lg transition-all duration-300 ${isScanning || scannerError ? "max-h-[350px] opacity-100" : "max-h-0 opacity-0"}`}
            >
              {scannerError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8 px-4 bg-muted/20 rounded-lg border border-red-500/20">
                  <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-red-500" />
                  </div>
                  <p className="text-sm text-red-400 text-center">
                    {scannerError}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-1 hover:bg-primary/20 hover:border-primary"
                    onClick={() => {
                      setScannerError(null);
                      startScanner();
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative aspect-square max-h-[280px] w-full bg-black rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                    />
                    {isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-48 h-48 border-2 border-primary/60 rounded-lg" />
                      </div>
                    )}
                  </div>
                  <p className="text-center text-xs text-muted-foreground mt-2">
                    Point your camera at a QR code
                  </p>
                </>
              )}
            </div>
          </div>

          <DialogFooter className="mt-6 flex-col-reverse sm:flex-row gap-2 sm:gap-3">
            <Button
              variant="ghost"
              onClick={() => setConnectDialogOpen(false)}
              className="rounded-full w-full sm:w-auto h-11"
            >
              Cancel
            </Button>
            <Button
              className="font-semibold rounded-full bg-primary hover:bg-primary/90 text-white w-full sm:w-auto h-11 px-7"
              onClick={() => handleConnect()}
              disabled={!connectionIdInput.trim()}
            >
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Export with Suspense boundary to prevent hydration errors
export default function Receive() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <ReceiveContent />
    </Suspense>
  );
}
