'use client';

import { useEffect } from 'react';
import { discovery } from './discovery';
import { registerTools } from './register';

export default function WebMCP() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_WEBMCP === 'true') return registerTools(discovery);
  }, []);
  return null;
}
