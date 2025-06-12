"use client";

import React from "react";
import { HashLoader } from "react-spinners";

interface LoaderProps {
  loading?: boolean;
}

const Loader: React.FC<LoaderProps> = ({ loading = false }) => {
  if (!loading) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white/60  flex items-center justify-center">
      <HashLoader color="#2563eb" size={60} />
    </div>
  );
};

export default Loader;
