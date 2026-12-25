import { Routes, Route, Navigate } from "react-router-dom";
import Splash from "./pages/Splash.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import LoadingScreen from "./pages/LoadingScreen.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import TransferPage from "./pages/TransferPage.jsx";
import Split from "./pages/Split.jsx";
import Transactions from "./pages/Transactions.jsx";
import Notifications from "./pages/Notifications.jsx";
import Wallet from "./pages/Wallet.jsx";
import Budget from "./pages/Budget.jsx";
import Analytics from "./pages/Analytics.jsx";
import Reports from "./pages/Reports.jsx";
import Currency from "./pages/Currency.jsx";
import Profile from "./pages/Profile.jsx";
import Settings from "./pages/Settings.jsx";
import ScanPay from "./pages/ScanPay.jsx";
import PayMerchant from "./pages/PayMerchant.jsx";
import PaymentProcessing from "./pages/PaymentProcessing.jsx";
import PaymentSuccess from "./pages/PaymentSuccess.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/loading" element={<ProtectedRoute><LoadingScreen /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/send-money" element={<ProtectedRoute><TransferPage defaultMode="MOBILE" /></ProtectedRoute>} />
      <Route path="/bank-transfer" element={<ProtectedRoute><TransferPage defaultMode="BANK_ACCOUNT" /></ProtectedRoute>} />
      <Route path="/split" element={<ProtectedRoute><Split /></ProtectedRoute>} />
      <Route path="/split-groups" element={<ProtectedRoute><Split defaultTab="groups" /></ProtectedRoute>} />
      <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
      <Route path="/budget" element={<ProtectedRoute><Budget /></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/currency" element={<ProtectedRoute><Currency /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/scan-pay" element={<ProtectedRoute><ScanPay /></ProtectedRoute>} />
      <Route path="/pay-merchant" element={<ProtectedRoute><PayMerchant /></ProtectedRoute>} />
      <Route path="/payment-processing" element={<ProtectedRoute><PaymentProcessing /></ProtectedRoute>} />
      <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
