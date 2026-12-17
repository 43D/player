import { useMessages } from "../services/preferences";
import { useEffect, useState } from "react";

function remainingMinutes() {
    const now = new Date();
    for (const timeZone of ["Asia/Tokyo", "America/Chicago", "Europe/Paris"]) {
        const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(now);
        const [hours, minutes] = parts.split(":").map(Number);
        const time = hours * 60 + minutes;
        if (time >= 20 * 60 + 30 && time < 21 * 60 + 23) return 21 * 60 + 23 - time;
    }
    return 0;
}

export default function RankedAlert() {
    const t = useMessages();
    const [minutes, setMinutes] = useState(remainingMinutes);
    useEffect(() => {
        const timer = window.setInterval(() => setMinutes(remainingMinutes()), 30000);
        return () => clearInterval(timer);
    }, []);
    if (!minutes) return null;
    return <div className="alert alert-warning mt-2">
        <strong>{t.ranked} {minutes} {t.minutesLeft}</strong> {t.limited}
    </div>;
}
