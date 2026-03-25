import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Peer from "simple-peer";
import { SocketServerUrl } from "../config";

const SOCKET_SERVER_URL = SocketServerUrl ? SocketServerUrl.replace(/\/$/, "") : undefined;

function VideoCall({ roomId, onClose }) {
  const [remoteStreams, setRemoteStreams] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const socketRef = useRef(null);
  const userVideo = useRef(null);
  const peersRef = useRef([]);
  const localStreamRef = useRef(null);

  const createPeerConnection = (userToSignal, callerId, stream) => {
    const peer = new Peer({ initiator: true, trickle: false, stream });

    peer.on("signal", (signal) => {
      socketRef.current.emit("sending-signal", {
        userToSignal,
        callerId,
        signal,
      });
    });

    peer.on("stream", (remoteStream) => {
      setRemoteStreams((prev) => [...prev, { id: userToSignal, stream: remoteStream }]);
    });

    return peer;
  };

  const addPeer = (incomingSignal, callerId, stream) => {
    const peer = new Peer({ initiator: false, trickle: false, stream });

    peer.on("signal", (signal) => {
      socketRef.current.emit("returning-signal", {
        signal,
        callerId,
      });
    });

    peer.on("stream", (remoteStream) => {
      setRemoteStreams((prev) => [...prev, { id: callerId, stream: remoteStream }]);
    });

    peer.signal(incomingSignal);
    return peer;
  };

  useEffect(() => {
    socketRef.current = io(SOCKET_SERVER_URL || undefined, {
      transports: ["websocket"],
    });

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        localStreamRef.current = stream;
        if (userVideo.current) {
          userVideo.current.srcObject = stream;
        }

        socketRef.current.on("connect", () => {
          socketRef.current.emit("join-room", {
            roomId,
            userId: socketRef.current.id,
          });
        });

        socketRef.current.on("all-users", ({ users }) => {
          users.forEach((userId) => {
            const peer = createPeerConnection(userId, socketRef.current.id, stream);
            peersRef.current.push({ peerId: userId, peer });
          });
        });

        // When an existing participant sends us an offer, we create a non-initiator peer
        socketRef.current.on("user-signal", ({ signal, callerId }) => {
          const peer = addPeer(signal, callerId, stream);
          peersRef.current.push({ peerId: callerId, peer });
        });

        socketRef.current.on("receive-returned-signal", ({ signal, id }) => {
          const item = peersRef.current.find((p) => p.peerId === id);
          if (item) item.peer.signal(signal);
        });

        socketRef.current.on("user-left", ({ socketId }) => {
          const item = peersRef.current.find((p) => p.peerId === socketId);
          if (item) {
            item.peer.destroy();
            peersRef.current = peersRef.current.filter((p) => p.peerId !== socketId);
            setRemoteStreams((prev) => prev.filter((r) => r.id !== socketId));
          }
        });
      } catch (err) {
        console.error("Error accessing media devices:", err);
      }
    };

    init();

    return () => {
      peersRef.current.forEach(({ peer }) => peer.destroy());
      socketRef.current?.disconnect();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [roomId]);

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => (track.enabled = isMuted));
    setIsMuted(!isMuted);
  };

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => (track.enabled = isVideoOff));
    setIsVideoOff(!isVideoOff);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-gray-900 px-4 py-3 text-white">
          <div className="text-sm font-semibold">Live Interview ({roomId})</div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="rounded-full bg-white/10 px-3 py-1 text-sm hover:bg-white/20"
            >
              {isMuted ? "Unmute" : "Mute"}
            </button>
            <button
              onClick={toggleVideo}
              className="rounded-full bg-white/10 px-3 py-1 text-sm hover:bg-white/20"
            >
              {isVideoOff ? "Show Video" : "Hide Video"}
            </button>
            <button
              onClick={onClose}
              className="rounded-full bg-red-500 px-3 py-1 text-sm hover:bg-red-600"
            >
              End
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          <div className="flex flex-col gap-2">
            <div className="text-xs text-gray-500">You</div>
            <div className="relative rounded-2xl overflow-hidden bg-black">
              <video
                ref={userVideo}
                autoPlay
                muted
                playsInline
                className="h-80 w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs text-gray-500">Remote</div>
            <div className="relative rounded-2xl overflow-hidden bg-black">
              {remoteStreams.length === 0 ? (
                <div className="flex h-80 items-center justify-center text-gray-400">
                  Waiting for participant...
                </div>
              ) : (
                <video
                  ref={(el) => {
                    if (!el) return;
                    // Attach the first remote stream
                    if (!el.srcObject && remoteStreams[0]) {
                      el.srcObject = remoteStreams[0].stream;
                    }
                  }}
                  autoPlay
                  playsInline
                  className="h-80 w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 text-xs text-gray-500">
          This call is peer-to-peer (WebRTC). If you close this window, the call will end.
        </div>
      </div>
    </div>
  );
}

export default VideoCall;
