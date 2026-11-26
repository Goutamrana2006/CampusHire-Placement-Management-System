import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./styles/global.css";
import "./styles/footer.css";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Companies from "./pages/Companies";
import CompanyDetails from "./pages/CompanyDetails";
import Jobs from "./pages/Jobs";
import JobDetails from "./pages/JobDetails";
import ApplyJob from "./pages/ApplyJob";
import Applications from "./pages/Applications";
import Profile from "./pages/Profile";
import RecruiterDashboard from "./pages/RecruiterDashboard";
import TPODashboard from "./pages/TPODashboard";
import StudentDashboard from "./pages/StudentDashboard";
import RecruiterJobs from "./pages/RecruiterJobs";
import AdminDashboard from "./pages/AdminDashboard";

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/forgot-password"
              element={<ForgotPassword />}
            />

            <Route path="/companies" element={<Companies />} />
            <Route
              path="/companies/:id"
              element={<CompanyDetails />}
            />

            {/* Jobs */}
            <Route path="/jobs" element={<Jobs />} />

            {/* Specific job application route */}
            <Route
              path="/jobs/:id/apply"
              element={<ApplyJob />}
            />

            {/* Individual job details route */}
            <Route
              path="/jobs/:id"
              element={<JobDetails />}
            />

            <Route
              path="/applications"
              element={<Applications />}
            />

            <Route path="/profile" element={<Profile />} />

            <Route
              path="/recruiter-dashboard"
              element={<RecruiterDashboard />}
            />

            <Route
              path="/tpo-dashboard"
              element={<TPODashboard />}
            />

            <Route
              path="/student-dashboard"
              element={<StudentDashboard />}
            />

            <Route
              path="/recruiter-jobs"
              element={<RecruiterJobs />}
            />

            <Route
              path="/admin-dashboard"
              element={<AdminDashboard />}
            />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
