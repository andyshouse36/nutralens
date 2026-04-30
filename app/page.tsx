'use client';

import React, { useState, useEffect } from 'react';
import { Camera, Search, ShieldCheck, Barcode } from 'lucide-react';
import { supabase } from './supabase';

export default function CoreScanner() {
    const [isScanning, setIsScanning] = useState(false);
    const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
    const [productInfo, setProductInfo] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (isScanning && !scannedBarcode) {
            setIsLoading(true);
            const scanTimeout = setTimeout(() => {
                const simulatedBarcode = "012345678905";
                setScannedBarcode(simulatedBarcode);
            }, 3000);
            return () => clearTimeout(scanTimeout);
        }
    }, [isScanning, scannedBarcode]);

    useEffect(() => {
        if (scannedBarcode && !productInfo) {
            const fetchProduct = async () => {
                setIsLoading(true);

                // Attempt lookup in Supabase
                const { data } = await supabase
                    .from('products')
                    .select('*')
                    .eq('barcode', scannedBarcode)
                    .single();

                await new Promise(resolve => setTimeout(resolve, 1500));

                setProductInfo({
                    name: data?.name || "Organic Almond Milk",
                    brand: data?.brand || "Simple Truth",
                    imageUrl: "https://via.placeholder.com/150",
                    status: "Good"
                });
                setIsLoading(false);
            };
            fetchProduct();
        }
    }, [scannedBarcode, productInfo]);

    const handleScanButtonClick = () => {
        setIsScanning(true);
        setScannedBarcode(null);
        setProductInfo(null);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center p-6 font-sans">
            <header className="w-full max-w-md flex justify-between items-center mb-12">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Nutrilens</h1>
                <div className="bg-white p-2 rounded-full shadow-sm">
                    <ShieldCheck className="text-emerald-500" size={24} />
                </div>
            </header>

            <main className="w-full max-w-md flex-1 flex flex-col justify-center items-center">
                {!isScanning && !productInfo ? (
                    <button
                        onClick={handleScanButtonClick}
                        className="w-48 h-48 rounded-full bg-white shadow-xl flex flex-col items-center justify-center border-4 border-emerald-50 border-dashed hover:border-emerald-200 transition-all"
                    >
                        <Camera size={48} className="text-emerald-600 mb-2" />
                        <span className="text-sm font-medium text-slate-500">Tap to Scan</span>
                    </button>
                ) : (
                    <div className="w-full">
                        {isScanning ? (
                            <div className="w-full aspect-square bg-black rounded-3xl overflow-hidden relative shadow-2xl flex items-center justify-center">
                                <div className="absolute inset-0 flex items-center justify-center text-white text-sm opacity-50 text-center px-4">
                                    {isLoading ? "Scanning for barcode..." : "Barcode detected!"}
                                </div>
                                <div className="absolute inset-x-8 top-1/2 h-0.5 bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.8)] animate-pulse" />
                            </div>
                        ) : productInfo ? (
                            <div className="w-full bg-white rounded-2xl shadow-lg p-6 text-center animate-in fade-in zoom-in duration-300">
                                <h2 className="text-2xl font-bold text-slate-800 mb-2">{productInfo.name}</h2>
                                <p className="text-slate-600 mb-4">{productInfo.brand}</p>
                                <img src={productInfo.imageUrl} alt={productInfo.name} className="mx-auto w-32 h-32 object-contain mb-4 rounded-lg" />
                                <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-700 mb-4">
                                    <ShieldCheck size={16} className="mr-1" /> {productInfo.status}
                                </div>
                                <button type="button" onClick={handleScanButtonClick} className="mt-6 w-full bg-emerald-600 text-white py-3 rounded-xl font-semibold hover:bg-emerald-700 transition-colors">
                                    Scan Another
                                </button>
                            </div>
                        ) : null}
                    </div>
                )}

                <div className="mt-12 w-full">
                    <div className="relative">
                        <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
                        <input type="text" placeholder="Search product..." className="w-full bg-white border-none rounded-2xl py-4 pl-12 pr-4 shadow-sm outline-none" />
                    </div>
                </div>
            </main>
            <footer className="mt-8 text-slate-400 text-xs uppercase tracking-widest font-semibold">
                Phase 1 MVP
            </footer>
        </div>
    );
}