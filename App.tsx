
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import LandingPage from './pages/LandingPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import { JewelryItem } from './types';

const App: React.FC = () => {
  const [jewelryItems, setJewelryItems] = useState<JewelryItem[]>([]);
  const [isLoadingJewelry, setIsLoadingJewelry] = useState(true);

  useEffect(() => {
    const fetchJewelry = async () => {
      setIsLoadingJewelry(true);
      try {
        const response = await fetch(`/rajaJewellers/api/get_jewelry.php?t=${Date.now()}`);
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          setJewelryItems(data);
        } catch (jsonErr) {
          console.error("API Error: Expected JSON but received:", text.substring(0, 100));
        }
      } catch (e) {
        console.error("Failed to load jewelry from database", e);
      } finally {
        setIsLoadingJewelry(false);
      }
    };

    fetchJewelry();
  }, []);

  // Shared fetch function
  const refreshJewelry = async () => {
    try {
      const response = await fetch(`/rajaJewellers/api/get_jewelry.php?t=${Date.now()}`);
      const data = await response.json();
      setJewelryItems(data);
    } catch (e) {
      console.error("Refresh failed", e);
    }
  };

  const handleAddJewelry = async (newItem: JewelryItem) => {
    try {
      const response = await fetch('/rajaJewellers/api/add_jewelry.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
      if (response.ok) {
        await refreshJewelry();
      } else {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to add jewelry');
      }
    } catch (e) {
      console.error("Failed to add jewelry", e);
      throw e;
    }
  };

  const handleDeleteJewelry = async (id: string) => {
    try {
      const response = await fetch(`/rajaJewellers/api/delete_jewelry.php?id=${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        await refreshJewelry();
      } else {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to delete jewelry');
      }
    } catch (e) {
      console.error("Failed to delete jewelry", e);
    }
  };

  const handleUpdateJewelry = async (updatedItem: JewelryItem) => {
    try {
      const response = await fetch('/rajaJewellers/api/update_jewelry.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem)
      });
      if (response.ok) {
        await refreshJewelry();
        return true;
      }
      return false;
    } catch (e) {
      console.error("Failed to update jewelry", e);
      return false;
    }
  };



  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <BrowserRouter basename="/rajaJewellers">
        <Routes>
          <Route path="/" element={<LandingPage jewelryItems={jewelryItems} />} />
          <Route
            path="/admin"
            element={
              <AdminDashboard
                jewelryItems={jewelryItems}
                onAdd={handleAddJewelry}
                onDelete={handleDeleteJewelry}
                onUpdate={handleUpdateJewelry}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
};

export default App;
