import {Parser} from 'binary-parser';
import { decodeText, encodeText } from './fftext';
import { decodeJapaneseTextRecord, encodeJapaneseText } from './japanese-text';
import { GameLanguage } from '@/lib/ff7-data';

const text = new Parser().string('', {greedy: true});

const ffText = new Parser()
    .wrapped('', {
        wrapper: decodeText,
        type: text,
        readUntil: function(byte: number) {
            return byte === 0xFF;
        }
    })
    
const mesMessage = new Parser()
    .uint16le('offset')
    .pointer('text', {
        type: ffText,
        offset: 'offset'
    })

const mesParser = new Parser()
    .uint16le('numMessages')
    .array('messages', {
        type: mesMessage,
        length: 'numMessages'
    })

interface Message {
    offset: number;
    text: string;
}

interface Messages {
    numMessages: number;
    messages: Message[];
}

export class MesFile {
    data: Messages;
    private originalJapaneseMessages: { text: string; bytes: Uint8Array }[] = [];

    constructor(data?: Uint8Array, private language: GameLanguage = 'en') {
        if (data) {
            if (language === 'ja') {
                const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
                const numMessages = view.getUint16(0, true);
                if (2 + numMessages * 2 > data.length) throw new Error('Invalid message offset table');
                const messages = Array.from({ length: numMessages }, (_, index) => {
                    const offset = view.getUint16(2 + index * 2, true);
                    if (offset >= data.length) throw new Error(`Invalid message offset ${offset}`);
                    const decoded = decodeJapaneseTextRecord(data.subarray(offset));
                    this.originalJapaneseMessages.push({ text: decoded.text, bytes: data.slice(offset, offset + decoded.length) });
                    return { offset, text: decoded.text };
                });
                this.data = { numMessages, messages };
            } else {
                this.data = mesParser.parse(data);
            }
        } else {
            this.data = {
                numMessages: 0,
                messages: []
            };
        }
    }

    readMessage(index: number) {
        return this.data.messages[index];
    }

    setMessage(index: number, message: string) {
        this.data.messages[index].text = message;
    }

    setMessages(messages: string[]) {
        let pos = 2 + messages.length * 2;
        this.data.messages = messages.map((text, index) => {
            const offset = pos;
            pos += this.messageBytes(text, index).length;
            return {
                offset,
                text
            }
        });
    }

    private messageBytes(text: string, index: number): Uint8Array {
        const original = this.originalJapaneseMessages[index];
        if (this.language === 'ja') {
            return original?.text === text ? original.bytes : encodeJapaneseText(text);
        }
        return encodeText(text);
    }

    writeMessages(): Uint8Array {
        const MAX_MESSAGE_LENGTH = 0x1000;
        const out = new Uint8Array(MAX_MESSAGE_LENGTH);
        const view = new DataView(out.buffer);
        const numMessages = this.data.messages.length;
        let pos = 0;

        view.setUint16(pos, numMessages, true);
        pos += 2;

        let offset = 2 + numMessages * 2;

        for (const [index, message] of this.data.messages.entries()) {
            const text = this.messageBytes(message.text, index);

            view.setUint16(pos, offset, true);
            pos += 2;

            if (offset + text.length > MAX_MESSAGE_LENGTH) {
                throw new Error("Messages exceed maximum length of 4096 bytes.");
            }

            out.set(text, offset);

            offset += text.length;
        }

        return out;
    }
}