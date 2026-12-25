
import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./index.css";
import "./App.css";

import { SocketProvider } from "./context/SocketContext";
import { GoogleOAuthProvider } from "@react-oauth/google";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <GoogleOAuthProvider
      clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}
    >
      <SocketProvider>
        <App />
      </SocketProvider>
    </GoogleOAuthProvider>
  </React.StrictMode>
);
