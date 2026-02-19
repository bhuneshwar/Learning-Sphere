import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setConnected, setReconnecting } from '../../store/slices/socketSlice';
import { initializeSocket, disconnectSocket, isSocketConnected } from '../../services/socketService';
import './ConnectionStatus.css';

const ConnectionStatus = () => {
  const dispatch = useDispatch();
  const { connected, reconnecting } = useSelector(state => state.socket);
  const { user, token } = useSelector(state => state.auth);
  const [showReconnectButton, setShowReconnectButton] = useState(false);

  useEffect(() => {
    if (user && token) {
      const socket = initializeSocket();
      
      if (!socket) {
        setShowReconnectButton(true);
      }
      
      // Check connection status periodically
      const interval = setInterval(() => {
        const isConnected = isSocketConnected();
        dispatch(setConnected(isConnected));
      }, 5000);

      return () => {
        clearInterval(interval);
      };
    }
  }, [user, token, dispatch]);

  useEffect(() => {
    if (!connected && user) {
      const timer = setTimeout(() => {
        setShowReconnectButton(true);
      }, 10000);
      return () => clearTimeout(timer);
    } else {
      setShowReconnectButton(false);
    }
  }, [connected, user]);

  const handleReconnect = () => {
    dispatch(setReconnecting(true));
    disconnectSocket();
    setTimeout(() => {
      initializeSocket();
      dispatch(setReconnecting(false));
    }, 1000);
  };

  // Don't show if user is not logged in
  if (!user) return null;

  // Show nothing if connected
  if (connected && !reconnecting) return null;

  return (
    <div className="connection-status">
      <div className={`status-indicator ${connected ? 'connected' : 'disconnected'}`}>
        <span className="status-dot"></span>
        <span className="status-text">
          {reconnecting ? 'Reconnecting...' : connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      
      {!connected && showReconnectButton && (
        <button 
          className="reconnect-btn"
          onClick={handleReconnect}
          disabled={reconnecting}
        >
          {reconnecting ? 'Connecting...' : 'Reconnect'}
        </button>
      )}
    </div>
  );
};

export default ConnectionStatus;
