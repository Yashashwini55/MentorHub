"use client";

import { API_URL } from "@/lib/api";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

interface VideoCallProps {
  sessionId: number;
  currentUserId: number;
  receiverId: number;
  mode: "audio" | "video";
  currentUserName: string;
  currentUserRole: "STUDENT" | "MENTOR";
  receiverName: string;
  receiverRole: "STUDENT" | "MENTOR";
  onEndCall: () => void;
}

interface CallSignal {
  sessionId: number;
  senderId: number;
  receiverId: number;
  type:
    | "JOIN"
    | "READY"
    | "OFFER"
    | "ANSWER"
    | "ICE_CANDIDATE"
    | "END_CALL"
    | "CAMERA_STATUS";
  data?: {
    sdp?: RTCSessionDescriptionInit;
    candidate?: RTCIceCandidateInit;
    cameraEnabled?: boolean;
  };
}

export default function VideoCall({
  sessionId,
  currentUserId,
  receiverId,
  mode,
  currentUserName,
  currentUserRole,
  receiverName,
  receiverRole,
  onEndCall,
}: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const stompRef = useRef<Client | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);

  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescriptionSetRef = useRef(false);
  const offerStartedRef = useRef(false);
  const mutedRef = useRef(false);
  const endedRef = useRef(false);

  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const localSpeakingRef = useRef(false);
  const remoteSpeakingRef = useRef(false);

  const onEndCallRef = useRef(onEndCall);

  const floatingRef = useRef<HTMLElement>(null);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  // Keep the latest remote camera state available inside WebRTC callbacks.
  const remoteCameraOffRef = useRef(mode === "audio");

  const [position, setPosition] = useState({ x: 24, y: 90 });

  const [connecting, setConnecting] = useState(true);
  const [callStatus, setCallStatus] = useState("Connecting...");
  const [error, setError] = useState("");

  const [isMuted, setIsMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(mode === "audio");

  const [remoteConnected, setRemoteConnected] = useState(false);
  const [remoteVideoAvailable, setRemoteVideoAvailable] = useState(false);
  const [remoteCameraOff, setRemoteCameraOff] = useState(mode === "audio");

  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);

  useEffect(() => {
    onEndCallRef.current = onEndCall;
  }, [onEndCall]);

  useEffect(() => {
    remoteCameraOffRef.current = remoteCameraOff;
  }, [remoteCameraOff]);

  // Floating window position
  useEffect(() => {
    const updatePosition = () => {
      const panel = floatingRef.current;
      if (!panel) return;

      const maxX = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - panel.offsetHeight - 8);

      setPosition((previous) => ({
        x: Math.min(previous.x, maxX),
        y: Math.min(previous.y, maxY),
      }));
    };

    setPosition({
      x: Math.max(8, window.innerWidth - 460),
      y: 90,
    });

    window.addEventListener("resize", updatePosition);

    return () => window.removeEventListener("resize", updatePosition);
  }, []);

  // Drag window
  const handleDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    const panel = floatingRef.current;
    if (!panel) return;

    event.preventDefault();

    const rect = panel.getBoundingClientRect();

    draggingRef.current = true;

    dragOffsetRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;

    const panel = floatingRef.current;
    if (!panel) return;

    const maxX = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - panel.offsetHeight - 8);

    setPosition({
      x: Math.max(8, Math.min(event.clientX - dragOffsetRef.current.x, maxX)),
      y: Math.max(8, Math.min(event.clientY - dragOffsetRef.current.y, maxY)),
    });
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Send signaling message
  const sendSignal = useCallback(
    (type: CallSignal["type"], data?: CallSignal["data"]) => {
      const client = stompRef.current;

      if (!client?.connected || endedRef.current) {
        console.warn("Signal not sent: WebSocket is not connected.", type);
        return;
      }

      const signal: CallSignal = {
        sessionId,
        senderId: currentUserId,
        receiverId,
        type,
        data,
      };

      console.log("Sending call signal:", signal);

      client.publish({
        destination: "/app/call.signal",
        body: JSON.stringify(signal),
      });
    },
    [sessionId, currentUserId, receiverId]
  );

  // Attach remote stream whenever remote video element is created
  const attachRemoteVideo = useCallback((element: HTMLVideoElement | null) => {
    remoteVideoRef.current = element;

    if (element && remoteStreamRef.current) {
      element.srcObject = remoteStreamRef.current;

      void element.play().catch((err) => {
        console.log("Remote video playback:", err);
      });
    }
  }, []);

  // Send current camera state
  const sendCameraStatus = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];

    const cameraEnabled = mode === "video" && !!track && track.enabled;

    console.log("Sending camera status:", {
      sessionId,
      senderId: currentUserId,
      receiverId,
      cameraEnabled,
    });

    sendSignal("CAMERA_STATUS", {
      cameraEnabled,
    });
  }, [mode, sendSignal, sessionId, currentUserId, receiverId]);

  // Speaking detection cleanup
  const stopSpeakingDetection = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    localSpeakingRef.current = false;
    remoteSpeakingRef.current = false;

    setLocalSpeaking(false);
    setRemoteSpeaking(false);
  }, []);

  // Speaking detection
  const startSpeakingDetection = useCallback(() => {
    stopSpeakingDetection();

    const local = localStreamRef.current;
    const remote = remoteStreamRef.current;

    if (!local && !remote) return;

    try {
      const context = new AudioContext();
      audioContextRef.current = context;

      const localAnalyser = local?.getAudioTracks().length
        ? context.createAnalyser()
        : null;

      const remoteAnalyser = remote?.getAudioTracks().length
        ? context.createAnalyser()
        : null;

      if (localAnalyser && local) {
        context.createMediaStreamSource(local).connect(localAnalyser);
        localAnalyser.fftSize = 512;
        localAnalyser.smoothingTimeConstant = 0.75;
      }

      if (remoteAnalyser && remote) {
        context.createMediaStreamSource(remote).connect(remoteAnalyser);
        remoteAnalyser.fftSize = 512;
        remoteAnalyser.smoothingTimeConstant = 0.75;
      }

      const localData = localAnalyser
        ? new Uint8Array(localAnalyser.frequencyBinCount)
        : null;

      const remoteData = remoteAnalyser
        ? new Uint8Array(remoteAnalyser.frequencyBinCount)
        : null;

      const detect = () => {
        if (localAnalyser && localData) {
          localAnalyser.getByteFrequencyData(localData);

          const average =
            localData.reduce((a, b) => a + b, 0) / localData.length;

          const speaking = average > 18 && !mutedRef.current;

          if (speaking !== localSpeakingRef.current) {
            localSpeakingRef.current = speaking;
            setLocalSpeaking(speaking);
          }
        }

        if (remoteAnalyser && remoteData) {
          remoteAnalyser.getByteFrequencyData(remoteData);

          const average =
            remoteData.reduce((a, b) => a + b, 0) / remoteData.length;

          const speaking = average > 18;

          if (speaking !== remoteSpeakingRef.current) {
            remoteSpeakingRef.current = speaking;
            setRemoteSpeaking(speaking);
          }
        }

        animationFrameRef.current = requestAnimationFrame(detect);
      };

      void context.resume();
      detect();
    } catch (err) {
      console.error("Speaking detection error:", err);
    }
  }, [stopSpeakingDetection]);

  // Reset peer connection
  const resetPeer = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;

    remoteStreamRef.current = null;
    remoteDescriptionSetRef.current = false;
    offerStartedRef.current = false;
    pendingIceRef.current = [];

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    setRemoteConnected(false);
    setRemoteVideoAvailable(false);
    setRemoteSpeaking(false);
    setCallStatus("Reconnecting...");
  }, []);

  // Flush ICE candidates
  const flushPendingIce = async (peer: RTCPeerConnection) => {
    if (!peer.remoteDescription) return;

    const candidates = [...pendingIceRef.current];
    pendingIceRef.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("ICE candidate error:", err);
      }
    }
  };

  // Create WebRTC peer
  const createPeer = useCallback(() => {
    if (peerRef.current) return peerRef.current;

    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    peerRef.current = peer;

    const local = localStreamRef.current;

    local?.getTracks().forEach((track) => {
      peer.addTrack(track, local);
    });

    peer.ontrack = (event) => {
      let stream = event.streams[0];

      if (!stream) {
        stream = remoteStreamRef.current ?? new MediaStream();

        if (!stream.getTracks().some((t) => t.id === event.track.id)) {
          stream.addTrack(event.track);
        }
      }

      remoteStreamRef.current = stream;

      if (event.track.kind === "video") {
        const videoTrack = event.track;

        setRemoteVideoAvailable(
          !remoteCameraOffRef.current &&
            videoTrack.readyState === "live" &&
            !videoTrack.muted
        );

        videoTrack.onmute = () => {
          console.log("Remote video track muted.");
          setRemoteVideoAvailable(false);
        };

        videoTrack.onunmute = () => {
          console.log("Remote video track unmuted.");

          if (!remoteCameraOffRef.current) {
            setRemoteVideoAvailable(true);
          }
        };

        videoTrack.onended = () => {
          console.log("Remote video track ended.");
          setRemoteVideoAvailable(false);
        };
      }

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
        void remoteVideoRef.current.play().catch(() => {});
      }

      setRemoteConnected(true);
      setCallStatus("Connected");

      startSpeakingDetection();
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal("ICE_CANDIDATE", {
          candidate: event.candidate.toJSON(),
        });
      }
    };

    peer.onconnectionstatechange = () => {
      switch (peer.connectionState) {
        case "connected":
          setRemoteConnected(true);
          setCallStatus("Connected");
          setError("");
          break;

        case "disconnected":
          setCallStatus("Connection interrupted. Reconnecting...");
          break;

        case "failed":
          setCallStatus("Connection failed");
          setError(
            "Connection failed. Check your network and try refreshing both participants."
          );
          break;

        case "closed":
          setRemoteConnected(false);
          setRemoteVideoAvailable(false);
          break;
      }
    };

    return peer;
  }, [sendSignal, startSpeakingDetection]);

  // Create and send offer
  const startOffer = useCallback(async () => {
    if (
      endedRef.current ||
      offerStartedRef.current ||
      currentUserId > receiverId
    ) {
      return;
    }

    const peer = createPeer();

    try {
      offerStartedRef.current = true;

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      sendSignal("OFFER", {
        sdp: peer.localDescription?.toJSON(),
      });

      setCallStatus("Calling participant...");
    } catch (err) {
      offerStartedRef.current = false;
      console.error("Offer error:", err);
      setError("Unable to create video connection.");
    }
  }, [createPeer, currentUserId, receiverId, sendSignal]);

  // Handle incoming signals
  const handleSignal = useCallback(
    async (signal: CallSignal) => {
      console.log("Incoming call signal:", signal);

      if (
        signal.sessionId !== sessionId ||
        signal.senderId === currentUserId ||
        signal.receiverId !== currentUserId ||
        endedRef.current
      ) {
        console.warn(
          "Ignoring call signal because it does not match this call."
        );
        return;
      }

      try {
        switch (signal.type) {
          case "CAMERA_STATUS": {
            const cameraEnabled = signal.data?.cameraEnabled;

            console.log("Received remote camera status:", {
              senderId: signal.senderId,
              receiverId: signal.receiverId,
              cameraEnabled,
            });

            if (typeof cameraEnabled === "boolean") {
              const cameraIsOff = !cameraEnabled;

              // Update ref immediately so WebRTC callbacks use the latest state.
              remoteCameraOffRef.current = cameraIsOff;

              setRemoteCameraOff(cameraIsOff);

              if (cameraIsOff) {
                // Camera disabled: show the participant's avatar.
                setRemoteVideoAvailable(false);
              } else {
                // Camera enabled: restore video if the remote track exists.
                const remoteTrack =
                  remoteStreamRef.current?.getVideoTracks()[0];

                const videoIsReady =
                  !!remoteTrack &&
                  remoteTrack.readyState === "live" &&
                  !remoteTrack.muted;

                setRemoteVideoAvailable(videoIsReady);

                console.log("Remote camera enabled. Video track:", {
                  exists: !!remoteTrack,
                  readyState: remoteTrack?.readyState,
                  muted: remoteTrack?.muted,
                  videoIsReady,
                });
              }
            }

            break;
          }

          case "JOIN": {
            console.log("Other participant joined.");

            // Avoid resetting an already-established peer connection.
            if (
              peerRef.current &&
              peerRef.current.connectionState !== "connected"
            ) {
              resetPeer();
            }

            sendSignal("READY");

            // Send our current camera state after the other participant joins.
            sendCameraStatus();

            if (currentUserId < receiverId) {
              await startOffer();
            }

            break;
          }

          case "READY": {
            console.log("Other participant is ready.");

            // Re-send our current camera status.
            sendCameraStatus();

            if (currentUserId < receiverId) {
              await startOffer();
            }

            break;
          }

          case "OFFER": {
            if (!signal.data?.sdp) return;

            if (
              peerRef.current &&
              peerRef.current.signalingState !== "stable"
            ) {
              resetPeer();
            }

            const peer = createPeer();

            await peer.setRemoteDescription(
              new RTCSessionDescription(signal.data.sdp)
            );

            remoteDescriptionSetRef.current = true;

            await flushPendingIce(peer);

            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);

            sendSignal("ANSWER", {
              sdp: peer.localDescription?.toJSON(),
            });

            setCallStatus("Connecting...");
            break;
          }

          case "ANSWER": {
            const peer = peerRef.current;

            if (
              !signal.data?.sdp ||
              !peer ||
              peer.signalingState !== "have-local-offer"
            ) {
              return;
            }

            await peer.setRemoteDescription(
              new RTCSessionDescription(signal.data.sdp)
            );

            remoteDescriptionSetRef.current = true;

            await flushPendingIce(peer);

            setCallStatus("Connecting...");
            break;
          }

          case "ICE_CANDIDATE": {
            if (!signal.data?.candidate) return;

            const peer = peerRef.current;
            const candidate = signal.data.candidate;

            if (!peer || !remoteDescriptionSetRef.current) {
              pendingIceRef.current.push(candidate);
            } else {
              await peer.addIceCandidate(new RTCIceCandidate(candidate));
            }

            break;
          }

          case "END_CALL": {
            endedRef.current = true;
            setCallStatus("The other participant ended the call.");
            onEndCallRef.current();
            break;
          }
        }
      } catch (err) {
        console.error("Signal handling error:", err);
        setError("A problem occurred while reconnecting the call.");
      }
    },
    [
      sessionId,
      currentUserId,
      receiverId,
      resetPeer,
      sendSignal,
      sendCameraStatus,
      startOffer,
      createPeer,
    ]
  );

  // Start camera, microphone and WebSocket
  useEffect(() => {
    let disposed = false;
    let activeClient: Client | null = null;

    const start = async () => {
      try {
        setConnecting(true);
        setError("");
        setCallStatus("Starting camera and microphone...");

        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in again.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === "video",
        });

        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        localStreamRef.current = stream;

        const localVideo = localVideoRef.current;

        if (localVideo) {
          localVideo.srcObject = stream;
          await localVideo.play().catch(() => {});
        }

        const client = new Client({
          webSocketFactory: () => new SockJS(`${API_URL}/ws`),

          connectHeaders: {
            Authorization: `Bearer ${token}`,
          },

          reconnectDelay: 3000,

          onConnect: () => {
            if (disposed) return;

            console.log("Call WebSocket connected.");

            setConnecting(false);
            setCallStatus("Waiting for participant...");

            // Subscribe before sending JOIN and camera status.
            client.subscribe(`/topic/session/${sessionId}/call`, (frame) => {
              if (disposed) return;

              try {
                const signal: CallSignal = JSON.parse(frame.body);
                void handleSignal(signal);
              } catch (err) {
                console.error("Invalid call signal:", err);
              }
            });

            // Announce that this participant has joined.
            sendSignal("JOIN");

            // Send initial camera status.
            sendCameraStatus();
          },

          onDisconnect: () => {
            if (!disposed) {
              console.log("Call WebSocket disconnected.");

              setConnecting(true);
              setCallStatus("Signalling disconnected. Reconnecting...");
            }
          },

          onStompError: (frame) => {
            console.error("STOMP error:", frame.headers, frame.body);

            if (!disposed) {
              setError("Video signalling server error.");
            }
          },

          onWebSocketError: (event) => {
            console.error("WebSocket error:", event);

            if (!disposed) {
              setError("Unable to connect to the video server.");
            }
          },
        });

        activeClient = client;
        stompRef.current = client;

        await client.activate();
      } catch (err) {
        console.error("Video startup failed:", err);

        if (!disposed) {
          setConnecting(false);

          setError(
            err instanceof Error
              ? err.name === "NotAllowedError"
                ? "Camera or microphone permission was denied."
                : err.message
              : "Unable to start video call."
          );
        }
      }
    };

    void start();

    return () => {
      disposed = true;

      stopSpeakingDetection();

      peerRef.current?.close();
      peerRef.current = null;

      localStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      localStreamRef.current = null;
      remoteStreamRef.current = null;

      if (activeClient) {
        void activeClient.deactivate();
      }

      stompRef.current = null;
    };
  }, [
    sessionId,
    currentUserId,
    receiverId,
    mode,
    handleSignal,
    sendSignal,
    sendCameraStatus,
    stopSpeakingDetection,
  ]);

  // End call
  const endCall = () => {
    if (endedRef.current) return;

    sendSignal("END_CALL");
    endedRef.current = true;

    onEndCallRef.current();
  };

  // Microphone
  const toggleMicrophone = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    mutedRef.current = !track.enabled;
    setIsMuted(!track.enabled);

    if (!track.enabled) {
      localSpeakingRef.current = false;
      setLocalSpeaking(false);
    }
  };

  // Camera
  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (!track) {
      console.error("Camera video track not found.");
      return;
    }

    const newCameraState = !track.enabled;

    track.enabled = newCameraState;

    setCameraOff(!newCameraState);

    console.log("Camera toggled:", {
      sessionId,
      currentUserId,
      receiverId,
      cameraEnabled: newCameraState,
    });

    sendSignal("CAMERA_STATUS", {
      cameraEnabled: newCameraState,
    });
  };

  const localAvatar = currentUserRole === "STUDENT" ? "👩‍🎓" : "👨‍🏫";

  const remoteAvatar = receiverRole === "STUDENT" ? "👩‍🎓" : "👨‍🏫";

  return (
    <section
      ref={floatingRef}
      className="video-room video-room-floating"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <div
        className="video-room-header video-room-drag-handle"
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
      >
        <div>
          <h2>{mode === "video" ? "Video Mentoring Room" : "Audio Call"}</h2>
          <p>Session #{sessionId}</p>
        </div>

        <div className="video-room-header-right">
          <span className="video-room-status">
            {connecting ? "Reconnecting..." : callStatus}
          </span>

          <span className="video-room-drag-hint" title="Drag to move">
            ⠿
          </span>
        </div>
      </div>

      {error && <div className="video-room-error">{error}</div>}

      <div
        className={`video-room-grid ${mode === "audio" ? "audio-mode" : ""}`}
      >
        {/* Local participant */}
        <div className={`video-tile ${localSpeaking ? "speaking" : ""}`}>
          {mode === "video" && !cameraOff ? (
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="video-tile-media"
            />
          ) : (
            <div className="video-avatar-overlay">
              <div className="video-avatar-circle">{localAvatar}</div>
              <h3>{currentUserName}</h3>
              <p>{mode === "audio" ? "Audio call" : "Camera is off"}</p>
            </div>
          )}

          <span className="video-tile-name">
            {currentUserName}
            {isMuted ? " · Muted" : ""}
            {localSpeaking ? " · Speaking" : ""}
          </span>

          {localSpeaking && (
            <span className="speaking-indicator">Speaking</span>
          )}
        </div>

        {/* Remote participant */}
        <div className={`video-tile ${remoteSpeaking ? "speaking" : ""}`}>
          {mode === "video" && !remoteCameraOff && remoteVideoAvailable ? (
            <video
              ref={attachRemoteVideo}
              autoPlay
              playsInline
              className="video-tile-media"
            />
          ) : (
            <div className="video-avatar-overlay">
              <div className="video-avatar-circle">{remoteAvatar}</div>
              <h3>{receiverName}</h3>
              <p>
                {!remoteConnected
                  ? "Waiting for participant..."
                  : mode === "audio"
                  ? "Audio call"
                  : remoteCameraOff
                  ? "Camera is off"
                  : "Connecting video..."}
              </p>
            </div>
          )}

          <span className="video-tile-name">
            {receiverName}
            {remoteSpeaking ? " · Speaking" : ""}
          </span>

          {remoteSpeaking && (
            <span className="speaking-indicator">Speaking</span>
          )}
        </div>
      </div>

      <div className="video-room-controls">
        <button
          type="button"
          onClick={toggleMicrophone}
          disabled={connecting}
          className={isMuted ? "control-active" : ""}
        >
          {isMuted ? "Unmute" : "Mute"}
        </button>

        {mode === "video" && (
          <button
            type="button"
            onClick={toggleCamera}
            disabled={connecting}
            className={cameraOff ? "control-active" : ""}
          >
            {cameraOff ? "Camera on" : "Camera off"}
          </button>
        )}

        <button type="button" className="video-end-button" onClick={endCall}>
          End call
        </button>
      </div>
    </section>
  );
}
