import { invoke } from '@tauri-apps/api/core';

export class CameraDialController {
    private readonly innerDial: SVGGElement | null;
    private animationFrameId: number | null = null;
    private snapTimeout: number | null = null;

    private targetRotation: number = 0;
    private currentRotation: number = 0;
    private velocity: number = 0;

    private readonly tension: number = 0.08;
    private readonly friction: number = 0.82;
    private readonly totalSlots: number = 18;

    private activeSlotIndex: number = -1;

    constructor(dialId: string) {
        this.innerDial = document.getElementById(dialId) as SVGGElement | null;
        this.init();
    }

    private init(): void {
        if (!this.innerDial) return;

        // Wir lesen das physische Mausrad/Trackpad aus, nicht die Fenster-Scrollbar
        window.addEventListener("wheel", this.onWheel, { passive: false });

        this.updateTransform();
        this.loop();
    }

    private onWheel = (e: WheelEvent): void => {
        // Blockiert das Standardverhalten des Browsers
        e.preventDefault();

        // Sensibilität des Trackpads (anpassbar)
        this.targetRotation -= e.deltaY * 0.15;

        // Wenn der Nutzer aufhört zu wischen, warten wir kurz auf die OS-Trägheit
        // und zwingen das Rad dann auf den exakten 20-Grad-Punkt.
        if (this.snapTimeout) {
            window.clearTimeout(this.snapTimeout);
        }

        this.snapTimeout = window.setTimeout(() => {
            this.targetRotation = Math.round(this.targetRotation / 20) * 20;
        }, 150);
    };

    private updateTransform(): void {
        if (this.innerDial) {
            this.innerDial.style.transform = `rotate(${this.currentRotation}deg)`;
        }
    }

    private checkSlotActivation(): void {
        // Berechnung des Index (0 bis 17) für das Endlos-Rad
        const normalizedTarget = ((this.targetRotation % 360) + 360) % 360;
        const currentSlot = Math.round((360 - normalizedTarget) % 360 / 20) % this.totalSlots;

        if (currentSlot !== this.activeSlotIndex && Math.abs(this.velocity) < 0.05) {
            // Nur auslösen, wenn das Rad physisch beim Ziel angekommen ist
            if (Math.abs(this.targetRotation - this.currentRotation) < 0.5) {
                this.activeSlotIndex = currentSlot;
                this.triggerBackendAction(currentSlot);
            }
        }
    }

    private triggerBackendAction(slotIndex: number): void {
        const slotName = `F${slotIndex + 1}`;
        invoke('handle_dial_selection', { slotIndex: slotIndex, slotName: slotName })
            .catch((error) => console.error("IPC-Fehler:", error));
    }

    private loop = (): void => {
        const diff = this.targetRotation - this.currentRotation;
        this.velocity += diff * this.tension;
        this.velocity *= this.friction;
        this.currentRotation += this.velocity;

        if (Math.abs(diff) > 0.01 || Math.abs(this.velocity) > 0.01) {
            this.updateTransform();
        } else {
            this.checkSlotActivation();
        }

        this.animationFrameId = window.requestAnimationFrame(this.loop);
    };

    public destroy(): void {
        window.removeEventListener("wheel", this.onWheel);
        if (this.animationFrameId !== null) {
            window.cancelAnimationFrame(this.animationFrameId);
        }
        if (this.snapTimeout !== null) {
            window.clearTimeout(this.snapTimeout);
        }
    }
}