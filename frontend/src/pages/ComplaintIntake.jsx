import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import AIAssistantPanel from "../components/AIAssistantPanel";
import ComplaintForm from "./ComplaintForm";
import { resetDraft } from "../features/complaints/complaintsSlice";

export default function ComplaintIntake() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const saveStatus = useSelector((state) => state.complaints.saveStatus);

  useEffect(() => {
    if (saveStatus === "succeeded") {
      navigate("/complaints");
      dispatch(resetDraft());
    }
  }, [saveStatus, navigate, dispatch]);

  return (
    <div className="intake-layout">
      <ComplaintForm />
      <AIAssistantPanel />
    </div>
  );
}
