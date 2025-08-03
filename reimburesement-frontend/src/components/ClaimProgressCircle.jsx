import React from "react";
import "./ClaimProgressCircle.css";

const ClaimProgressCircle = ({ status, auditTrail }) => {
  const steps = ["Submitted", "Approved", "Paid"];

  const isRejectedByManager = auditTrail?.some(
    (entry) =>
      entry.action === "Rejected" &&
      entry.by?.toLowerCase().includes("manager")
  );

  const isRejectedByFinance = auditTrail?.some(
    (entry) =>
      entry.action === "Rejected" &&
      entry.by?.toLowerCase().includes("finance")
  );

  const getCircleClass = (step) => {
    if (step === "Submitted") return "circle completed";

    if (step === "Approved") {
      if (isRejectedByManager) return "circle rejected";
      if (status === "Approved" || status === "Paid" || isRejectedByFinance)
        return "circle completed";
    }

    if (step === "Paid") {
      if (isRejectedByFinance) return "circle rejected";
      if (status === "Paid") return "circle completed";
    }

    return "circle";
  };

  const getLabel = (step) => {
    if (step === "Submitted") return "Submitted";
    if (step === "Approved") return isRejectedByManager ? "Rejected" : "Approved";
    if (step === "Paid") return isRejectedByFinance ? "Rejected" : "Paid";
  };

  const getLineClass = (fromStep) => {
    if (fromStep === "Submitted") return "line line-complete";

    if (fromStep === "Approved") {
      if (isRejectedByFinance) return "line line-rejected";
      if (status === "Paid") return "line line-complete";
    }

    return "line";
  };

  return (
    <div className="progress-wrapper">
      {steps.map((step, index) => (
        <div className="progress-step" key={index}>
          <div className={getCircleClass(step)}>{getLabel(step)}</div>
          {index < steps.length - 1 && <div className={getLineClass(step)}></div>}
        </div>
      ))}
    </div>
  );
};

export default ClaimProgressCircle;