// Rinde — UI runtime: Preact + htm (no build step).
import { h, render, Fragment, createContext } from '../../vendor/preact.mjs';
import { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect, useContext } from '../../vendor/hooks.mjs';
import htm from '../../vendor/htm.mjs';
export const html = htm.bind(h);
export { h, render, Fragment, createContext, useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect, useContext };
export const cx = (...a) => a.filter(Boolean).join(' ');
