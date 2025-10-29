import React, { createContext, useState, useEffect, ReactNode, useRef } from 'react';

// This is the code for our Web Worker. It will run in a separate thread.
const workerCode = `
  // Load the Pyodide script
  importScripts("https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js");

  let pyodideInstance;

  // Asynchronously load the Pyodide runtime and signal readiness.
  async function loadPyodideInstance() {
    try {
      console.log('Worker: Loading Pyodide...');
      pyodideInstance = await loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/"
      });
      console.log('Worker: Pyodide loaded.');
      self.postMessage({ type: 'ready' });
    } catch (error) {
      console.error('Worker: Pyodide failed to load.', error);
      self.postMessage({ type: 'error', data: 'Pyodide failed to load.' });
    }
  }
  
  const pyodideReadyPromise = loadPyodideInstance();

  // Listen for messages from the main thread
  self.onmessage = async (event) => {
    // Ensure Pyodide is loaded before trying to run code
    await pyodideReadyPromise;
    const { code } = event.data;

    if (!pyodideInstance) {
      self.postMessage({ type: 'error', data: 'Pyodide not initialized' });
      return;
    }

    try {
      // Expose callbacks to the worker's global scope so Python can call them
      pyodideInstance.globals.set('js_stdout_callback', (s) => self.postMessage({ type: 'stdout', data: s }));
      pyodideInstance.globals.set('js_stderr_callback', (s) => self.postMessage({ type: 'stderr', data: s }));
      pyodideInstance.globals.set('user_code_to_run', code);

      // Load any packages imported in the Python code
      await pyodideInstance.loadPackagesFromImports(code);

      // This Python script redirects stdout/stderr to our JS callbacks
      const pythonScript = \`
import sys

class JsStream:
    def __init__(self, callback):
        self.callback = callback
    def write(self, s):
        self.callback(s)
    def flush(self):
        pass

sys.stdout = JsStream(js_stdout_callback)
sys.stderr = JsStream(js_stderr_callback)

try:
    # Execute the user's code passed from the main thread
    exec(user_code_to_run)
except Exception as e:
    # Print exceptions to our custom stderr to send them back
    print(e, file=sys.stderr)
\`;

      await pyodideInstance.runPythonAsync(pythonScript);
      // Signal that execution is complete
      self.postMessage({ type: 'complete' });
    } catch (error) {
      self.postMessage({ type: 'error', data: error.message });
    } finally {
      // Clean up globals to prevent memory leaks
      pyodideInstance.globals.delete('js_stdout_callback');
      pyodideInstance.globals.delete('js_stderr_callback');
      pyodideInstance.globals.delete('user_code_to_run');
    }
  };
`;

interface PyodideContextType {
  isPyodideReady: boolean;
  runPython: (
    code: string,
    onOutput: (chunk: string, type: 'stdout' | 'stderr') => void
  ) => Promise<void>;
}

export const PyodideContext = createContext<PyodideContextType>({
  isPyodideReady: false,
  runPython: async () => {
    throw new Error('Pyodide context not ready');
  },
});

export const PyodideProvider = ({ children }: { children: ReactNode }) => {
  const [isPyodideReady, setIsPyodideReady] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  
  // A ref to store the state of the current Python execution
  const runStateRef = useRef<{
    onOutput: (chunk: string, type: 'stdout' | 'stderr') => void;
    resolve: () => void;
    reject: (reason?: any) => void;
  } | null>(null);

  useEffect(() => {
    // Create the worker from a Blob to avoid needing a separate file
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    workerRef.current = worker;

    worker.onmessage = (event) => {
      const { type, data } = event.data;
      switch (type) {
        case 'ready':
          console.log('Main: Pyodide worker is ready.');
          setIsPyodideReady(true);
          break;
        case 'stdout':
        case 'stderr':
          runStateRef.current?.onOutput(data, type);
          break;
        case 'complete':
          runStateRef.current?.resolve();
          runStateRef.current = null;
          break;
        case 'error':
          console.error('Main: Error from Pyodide worker:', data);
          runStateRef.current?.onOutput(data, 'stderr');
          // Still resolve, as we've handled the error by displaying it.
          runStateRef.current?.resolve(); 
          runStateRef.current = null;
          break;
      }
    };

    worker.onerror = (error) => {
      console.error("Main: Uncaught worker error:", error);
      runStateRef.current?.reject(error);
      runStateRef.current = null;
    }

    // Terminate the worker on cleanup
    return () => {
      worker.terminate();
      setIsPyodideReady(false);
    };
  }, []);

  const runPython = (
    code: string,
    onOutput: (chunk: string, type: 'stdout' | 'stderr') => void
  ): Promise<void> => {
    if (!workerRef.current) {
        return Promise.reject(new Error("Worker is not initialized."));
    }

    // Return a promise that will be resolved/rejected by the worker's message handler
    return new Promise((resolve, reject) => {
      runStateRef.current = { onOutput, resolve, reject };
      workerRef.current?.postMessage({ code });
    });
  };

  return (
    <PyodideContext.Provider value={{ isPyodideReady, runPython }}>
      {children}
    </PyodideContext.Provider>
  );
};
