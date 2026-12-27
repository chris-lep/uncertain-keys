/*
Copyright (c) 2026 Christopher Lepenik

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, version 3.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.
*/
const fs = require('fs');
const path = require('path');

const appJsContent = fs.readFileSync(path.resolve(__dirname, '../js/app.js'), 'utf8');
const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

const E5_INDEX = 16;

describe('Keyboard Input', () => {
    // Loaded once, because the app registers listeners on window.
    beforeAll(() => {
        const parsed = new DOMParser().parseFromString(indexHtml, 'text/html');
        parsed.querySelectorAll('script').forEach(script => script.remove());
        document.body.innerHTML = parsed.body.innerHTML;
        window.eval(appJsContent);
        document.dispatchEvent(new Event('DOMContentLoaded'));
    });

    afterEach(() => {
        window.dispatchEvent(new Event('blur'));
    });

    const sendKey = (type, key, code, { target = document.body, ...init } = {}) => {
        const event = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true, ...init });
        target.dispatchEvent(event);
        return event;
    };

    const isActive = (idx) => document.getElementById(`key-${idx}`).classList.contains('active');

    test('key down and up start and stop a note', () => {
        sendKey('keydown', 'a', 'KeyA');
        expect(isActive(0)).toBe(true);
        sendKey('keyup', 'a', 'KeyA');
        expect(isActive(0)).toBe(false);
    });

    test('losing window focus stops held notes', () => {
        sendKey('keydown', 'a', 'KeyA');
        sendKey('keydown', 'd', 'KeyD');
        window.dispatchEvent(new Event('blur'));
        expect(document.querySelectorAll('.key.active')).toHaveLength(0);
    });

    test('a note stops even if Shift changes the released character', () => {
        sendKey('keydown', ';', 'Semicolon');
        expect(isActive(E5_INDEX)).toBe(true);
        sendKey('keyup', ':', 'Semicolon', { shiftKey: true });
        expect(isActive(E5_INDEX)).toBe(false);
    });

    test('playing with a focused dropdown does not trigger its type-ahead', () => {
        const target = document.getElementById('waveform');
        expect(sendKey('keydown', 't', 'KeyT', { target }).defaultPrevented).toBe(true);
        expect(isActive(6)).toBe(true);
        expect(sendKey('keydown', 't', 'KeyT', { target, repeat: true }).defaultPrevented).toBe(true);
    });

    test('other keys and shortcuts keep their default behavior', () => {
        const target = document.getElementById('waveform');
        expect(sendKey('keydown', 'ArrowDown', 'ArrowDown', { target }).defaultPrevented).toBe(false);
        expect(sendKey('keydown', 's', 'KeyS', { target, ctrlKey: true }).defaultPrevented).toBe(false);
        expect(sendKey('keydown', 'a', 'KeyA').defaultPrevented).toBe(false);
    });
});
