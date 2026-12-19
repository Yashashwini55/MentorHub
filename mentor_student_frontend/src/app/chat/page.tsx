"use client";
import { API_URL } from "@/lib/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Editor from "@monaco-editor/react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { authFetch } from "@/lib/api";
import VideoCall from "@/components/VideoCall";
import "./chat.css";
import { Suspense } from "react";

interface CurrentUser {
  id?: number;
  userId?: number;
  name?: string;
  email?: string;
  role?: string;
}

interface Session {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  status: string;
}

interface Message {
  id?: number;
  sessionId: number;
  senderId: number;
  message: string;
  sentAt?: string;
}

interface CodeUpdate {
  sessionId: number;
  senderId: number;
  code: string;
  language: string;
}

interface CallSignal {
  sessionId: number;
  senderId: number;
  receiverId: number;
  type: "CALL_REQUEST" | "CALL_ACCEPT" | "CALL_REJECT";
  data?: {
    mode?: "audio" | "video";
  };
}

function ChatPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const sessionId = Number(searchParams.get("sessionId"));

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const currentUserId = Number(currentUser?.id ?? currentUser?.userId);

  const receiverId =
    currentUserId === session?.studentId
      ? session?.mentorId
      : session?.studentId;

  const isStudent = currentUserId === session?.studentId;

  const activeCallKey = `active-call-${sessionId}-${currentUserId}`;

  const stompClientRef = useRef<Client | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);

  const [language, setLanguage] = useState("java");

  const [code, setCode] = useState(
    'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello World!");\n  }\n}'
  );

  const [output, setOutput] = useState(
    "Your program output will appear here..."
  );

  const [incomingCall, setIncomingCall] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [callMode, setCallMode] = useState<"audio" | "video">("video");

  const [callerId, setCallerId] = useState<number | null>(null);
  const [callStatus, setCallStatus] = useState("");
  const [callError, setCallError] = useState("");

  const incomingCallRef = useRef(false);
  const callActiveRef = useRef(false);

  const saveActiveCall = useCallback(
    (mode: "audio" | "video") => {
      sessionStorage.setItem(
        activeCallKey,
        JSON.stringify({
          sessionId,
          currentUserId,
          receiverId,
          mode,
          active: true,
        })
      );
    },
    [activeCallKey, sessionId, currentUserId, receiverId]
  );

  const clearActiveCall = useCallback(() => {
    sessionStorage.removeItem(activeCallKey);
  }, [activeCallKey]);

  // LOAD USER AND SESSION
  useEffect(() => {
    let active = true;

    const loadWorkspace = async () => {
      try {
        if (!sessionId || !Number.isFinite(sessionId)) {
          throw new Error("Invalid session ID in URL.");
        }

        const token = localStorage.getItem("token");
        const storedUser = localStorage.getItem("user");

        if (!token || !storedUser) {
          router.replace("/login");
          return;
        }

        const user: CurrentUser = JSON.parse(storedUser);
        const userId = Number(user.id ?? user.userId);

        if (!userId) {
          throw new Error("User ID not found. Please log in again.");
        }

        const response = await authFetch(`/api/sessions/${sessionId}`);

        if (!response.ok) {
          throw new Error("Unable to load this session.");
        }

        const data: Session = await response.json();

        if (userId !== data.studentId && userId !== data.mentorId) {
          throw new Error("You are not a participant in this session.");
        }

        if (data.status !== "ACCEPTED") {
          throw new Error("Only accepted sessions can enter the workspace.");
        }

        if (active) {
          setCurrentUser(user);
          setSession(data);
        }
      } catch (error) {
        if (active) {
          setPageError(
            error instanceof Error ? error.message : "Unable to load workspace."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadWorkspace();

    return () => {
      active = false;
    };
  }, [sessionId, router]);

  // RESTORE CALL AFTER PAGE REFRESH
  useEffect(() => {
    if (!session || !currentUserId || !receiverId) return;

    const savedCall = sessionStorage.getItem(activeCallKey);

    if (!savedCall) return;

    try {
      const call = JSON.parse(savedCall);

      if (
        call.active &&
        call.sessionId === sessionId &&
        call.currentUserId === currentUserId &&
        call.receiverId === receiverId
      ) {
        setCallMode(call.mode === "audio" ? "audio" : "video");
        setCallActive(true);
        callActiveRef.current = true;
        setCallStatus("Reconnecting to video call...");
      } else {
        clearActiveCall();
      }
    } catch {
      clearActiveCall();
    }
  }, [
    session,
    currentUserId,
    receiverId,
    sessionId,
    activeCallKey,
    clearActiveCall,
  ]);

  // SEND CALL REQUEST
  const sendCallSignal = useCallback(
    (targetId: number, type: CallSignal["type"], mode?: "audio" | "video") => {
      const client = stompClientRef.current;

      if (!client?.connected) {
        setCallError("Signalling server is disconnected.");
        return false;
      }

      const signal: CallSignal = {
        sessionId,
        senderId: currentUserId,
        receiverId: targetId,
        type,
        data: mode ? { mode } : undefined,
      };

      client.publish({
        destination: "/app/call.signal",
        body: JSON.stringify(signal),
      });

      return true;
    },
    [sessionId, currentUserId]
  );

  // HANDLE INCOMING CALL REQUESTS
  const handleCallSignal = useCallback(
    (signal: CallSignal) => {
      if (
        signal.sessionId !== sessionId ||
        signal.senderId === currentUserId ||
        signal.receiverId !== currentUserId
      ) {
        return;
      }

      switch (signal.type) {
        case "CALL_REQUEST":
          if (callActiveRef.current || incomingCallRef.current) return;

          setCallerId(signal.senderId);
          setCallMode(signal.data?.mode || "video");
          setIncomingCall(true);
          incomingCallRef.current = true;
          setCallStatus("Incoming call...");
          setCallError("");
          break;

        case "CALL_ACCEPT": {
          const mode = signal.data?.mode || "video";

          saveActiveCall(mode);
          setCallMode(mode);
          setCallActive(true);
          callActiveRef.current = true;
          setIncomingCall(false);
          incomingCallRef.current = false;
          setCallStatus("Joining call...");
          setCallError("");
          break;
        }

        case "CALL_REJECT":
          clearActiveCall();
          setCallActive(false);
          callActiveRef.current = false;
          setIncomingCall(false);
          incomingCallRef.current = false;
          setCallerId(null);
          setCallStatus("Call rejected.");
          setCallError("The other participant rejected your call.");
          break;
      }
    },
    [sessionId, currentUserId, saveActiveCall, clearActiveCall]
  );

  // CONNECT CHAT, CODE AND CALL SIGNALING
  useEffect(() => {
    if (!session || !currentUserId || !receiverId) return;

    let active = true;

    const loadMessages = async () => {
      try {
        const response = await authFetch(`/api/messages/${sessionId}`);

        if (response.ok && active) {
          const history: Message[] = await response.json();
          setMessages(history);
        }
      } catch (error) {
        console.error("Message loading failed:", error);
      }
    };

    void loadMessages();

    const token = localStorage.getItem("token");

    if (!token) {
      setPageError("Authentication token not found. Please log in again.");
      return;
    }

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,

      onConnect: () => {
        if (!active) return;

        setConnected(true);

        client.subscribe(`/topic/session/${sessionId}`, (frame) => {
          if (!active) return;

          try {
            const received: Message = JSON.parse(frame.body);

            setMessages((previous) => {
              if (
                received.id &&
                previous.some((item) => item.id === received.id)
              ) {
                return previous;
              }

              return [...previous, received];
            });
          } catch (error) {
            console.error("Invalid chat message:", error);
          }
        });

        client.subscribe(`/topic/session/${sessionId}/code`, (frame) => {
          if (!active) return;

          try {
            const received: CodeUpdate = JSON.parse(frame.body);

            if (received.senderId !== currentUserId) {
              setCode(received.code);
              setLanguage(received.language);
            }
          } catch (error) {
            console.error("Invalid code update:", error);
          }
        });

        client.subscribe(`/topic/session/${sessionId}/call`, (frame) => {
          if (!active) return;

          try {
            const signal: CallSignal = JSON.parse(frame.body);
            handleCallSignal(signal);
          } catch (error) {
            console.error("Invalid call signal:", error);
          }
        });
      },

      onDisconnect: () => {
        if (active) setConnected(false);
      },

      onStompError: (frame) => {
        console.error("STOMP error:", frame.headers.message);
      },

      onWebSocketError: (error) => {
        console.error("WebSocket error:", error);
      },
    });

    stompClientRef.current = client;
    void client.activate();

    return () => {
      active = false;
      stompClientRef.current = null;
      setConnected(false);
      void client.deactivate();
    };
  }, [session, currentUserId, receiverId, sessionId, handleCallSignal]);

  // START CALL
  const startCall = (mode: "audio" | "video") => {
    if (!connected || !receiverId) {
      setCallError("Workspace connection is not ready.");
      return;
    }

    if (callActiveRef.current || incomingCallRef.current) return;

    setCallMode(mode);
    setCallError("");
    setCallStatus("Calling...");

    const sent = sendCallSignal(receiverId, "CALL_REQUEST", mode);

    if (!sent) setCallStatus("");
  };

  // ACCEPT CALL
  const acceptCall = () => {
    if (!callerId) return;

    const sent = sendCallSignal(callerId, "CALL_ACCEPT", callMode);

    if (sent) {
      saveActiveCall(callMode);
      setIncomingCall(false);
      incomingCallRef.current = false;
      setCallActive(true);
      callActiveRef.current = true;
      setCallStatus("Joining call...");
      setCallError("");
    }
  };

  // REJECT CALL
  const rejectCall = () => {
    if (callerId) {
      sendCallSignal(callerId, "CALL_REJECT");
    }

    clearActiveCall();
    setIncomingCall(false);
    incomingCallRef.current = false;
    setCallerId(null);
    setCallStatus("Call rejected.");
  };

  // END CALL
  const handleEndCall = useCallback(() => {
    clearActiveCall();

    setCallActive(false);
    callActiveRef.current = false;
    setIncomingCall(false);
    incomingCallRef.current = false;
    setCallerId(null);
    setCallStatus("Call ended.");
  }, [clearActiveCall]);

  // SEND CHAT
  const sendMessage = () => {
    const text = message.trim();
    if (!text) return;

    const client = stompClientRef.current;

    if (!client?.connected) {
      alert("Chat is not connected.");
      return;
    }

    client.publish({
      destination: "/app/chat",
      body: JSON.stringify({
        sessionId,
        senderId: currentUserId,
        message: text,
      }),
    });

    setMessage("");
  };

  // SHARE CODE
  const handleCodeChange = (value: string | undefined) => {
    const updatedCode = value || "";
    setCode(updatedCode);

    const client = stompClientRef.current;

    if (client?.connected) {
      client.publish({
        destination: "/app/code",
        body: JSON.stringify({
          sessionId,
          senderId: currentUserId,
          code: updatedCode,
          language,
        }),
      });
    }
  };

  // CHANGE LANGUAGE
  const handleLanguageChange = (nextLanguage: string) => {
    setLanguage(nextLanguage);

    const client = stompClientRef.current;

    if (client?.connected) {
      client.publish({
        destination: "/app/code",
        body: JSON.stringify({
          sessionId,
          senderId: currentUserId,
          code,
          language: nextLanguage,
        }),
      });
    }
  };

  // CODE EXECUTION PLACEHOLDER
  const runCode = () => {
    setOutput(
      "Code execution is not connected yet.\n\nNext step: connect a secure code execution service for Java, Python and JavaScript."
    );
  };

  if (loading) {
    return <div style={{ padding: 40 }}>Loading workspace...</div>;
  }

  if (pageError || !session || !currentUser) {
    return (
      <div style={{ padding: 40 }}>
        <h2>Unable to open workspace</h2>
        <p>{pageError || "Session not found."}</p>
        <button onClick={() => router.back()}>Go Back</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1 className="header-title">Mentor–Student Coding Workspace</h1>

          <p>
            Session #{session.id} ·{" "}
            {isStudent ? session.mentorName : session.studentName}
          </p>
        </div>

        <div className="header-actions">
          <span className="connection-status">
            {connected ? "● Connected" : "● Connecting..."}
          </span>

          {!callActive && (
            <>
              <button
                disabled={!connected || incomingCall}
                onClick={() => startCall("audio")}
              >
                📞 Audio Call
              </button>

              <button
                disabled={!connected || incomingCall}
                onClick={() => startCall("video")}
              >
                📹 Video Call
              </button>
            </>
          )}

          <button onClick={() => router.back()}>Exit Workspace</button>
        </div>
      </header>

      {callError && <p className="call-error-message">{callError}</p>}

      {incomingCall && (
        <div className="incoming-call-box">
          <h2>Incoming {callMode} call</h2>

          <p>
            {isStudent ? session.mentorName : session.studentName} is calling
            you.
          </p>

          <div className="incoming-call-actions">
            <button onClick={acceptCall}>Accept</button>
            <button onClick={rejectCall}>Reject</button>
          </div>
        </div>
      )}

      {callStatus && !callActive && !incomingCall && (
        <p className="call-status-message">{callStatus}</p>
      )}

      <main className="dashboard-main">
        <section className="workspace">
          <div className="editor-panel">
            <div className="panel-header">
              <h2 className="panel-title">Monaco Code Editor</h2>

              <select
                value={language}
                onChange={(event) => handleLanguageChange(event.target.value)}
                className="language-select"
              >
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>

            <div className="editor-container">
              <Editor
                height="100%"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                options={{
                  automaticLayout: true,
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                }}
              />
            </div>
          </div>

          <div className="terminal-panel">
            <div className="terminal-header">
              <h2 className="panel-title">Terminal / Output</h2>

              <button onClick={runCode} className="run-button">
                ▶ Run Code
              </button>
            </div>

            <pre className="terminal-output">{output}</pre>
          </div>
        </section>

        <section className="chat-panel">
          <div className="chat-header">
            <h2 className="chat-title">Live Chat</h2>

            <p className="chat-subtitle">
              {currentUser.name} ↔{" "}
              {isStudent ? session.mentorName : session.studentName}
            </p>
          </div>

          <div className="chat-messages">
            {messages.length === 0 && (
              <p className="empty-chat">
                No messages yet. Start the conversation!
              </p>
            )}

            {messages.map((msg, index) => (
              <div
                key={msg.id ?? index}
                className={`message-row ${
                  msg.senderId === currentUserId
                    ? "message-own"
                    : "message-other"
                }`}
              >
                <div className="message-bubble">
                  <p className="message-sender">
                    {msg.senderId === currentUserId
                      ? "You"
                      : isStudent
                      ? "Mentor"
                      : "Student"}
                  </p>

                  <p>{msg.message}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") sendMessage();
              }}
              placeholder="Type a message..."
              className="chat-input"
            />

            <button
              onClick={sendMessage}
              disabled={!connected || !message.trim()}
              className="send-button"
            >
              Send
            </button>
          </div>
        </section>
      </main>

      {callActive && receiverId && (
        <VideoCall
          key={`${sessionId}-${currentUserId}`}
          sessionId={sessionId}
          currentUserId={currentUserId}
          receiverId={receiverId}
          mode={callMode}
          currentUserName={
            currentUser.name ||
            (isStudent ? session.studentName : session.mentorName)
          }
          currentUserRole={isStudent ? "STUDENT" : "MENTOR"}
          receiverName={isStudent ? session.mentorName : session.studentName}
          receiverRole={isStudent ? "MENTOR" : "STUDENT"}
          onEndCall={handleEndCall}
        />
      )}
    </div>
  );
}
export default function ChatPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40 }}>Loading chat...</div>}>
      <ChatPageContent />
    </Suspense>
  );
}
