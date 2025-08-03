import React from "react";

const Logout = () => {
  const handleLogout = () => {
    
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <button
      onClick={handleLogout}
      style={{
        position: "absolute",
        top: "20px",
        right: "30px",
        backgroundColor: "#16a34a", 
        color: "white",
        padding: "8px 16px",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        fontWeight: "bold",
      }}
    >
      Logout
    </button>
  );
};

export default Logout;
