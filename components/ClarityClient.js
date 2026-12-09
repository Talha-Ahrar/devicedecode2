'use client';

import { useEffect } from 'react';
import Clarity from '@microsoft/clarity';

export default function ClarityClient({ projectId }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.__clarity_initialized) {
      Clarity.init(projectId);
      window.__clarity_initialized = true; // prevent double init
    }
  }, [projectId]);

  return null;
}
