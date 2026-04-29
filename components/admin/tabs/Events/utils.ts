export const formatEventDate = (dateString: string): string => {
    try {
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
        const parts = dateString.split('T')[0].split('-');
        if (parts.length === 3) {
            const yyyy = parseInt(parts[0]);
            const mm = parseInt(parts[1]) - 1;
            const dd = parseInt(parts[2]);
            const dateObj = new Date(yyyy, mm, dd);
            if (!isNaN(dateObj.getTime())) {
                return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            }
        }
        return dateString;
    } catch {
        return dateString;
    }
};
