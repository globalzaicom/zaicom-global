import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UserComboItemProps {
    name: string;
    username?: string;
    email: string;
    role?: string;
    image?: string;
    className?: string;
}

export function UserItem({
    name,
    username,
    email,
    role,
    image,
    className,
}: UserComboItemProps) {
    // Generate up to 2 initials (e.g., "John Doe" -> "JD")
    const initials = name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <div className={cn("flex items-center gap-3 py-1 text-left", className)}>
            <Avatar className="h-9 w-9 border border-border/60 shadow-xs">
                <AvatarImage src={image} alt={name} className="object-cover" />
                <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                    {initials}
                </AvatarFallback>
            </Avatar>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium leading-none text-foreground">
                        {name}
                    </span>
                    {username && (
                        <span className="truncate text-xs text-muted-foreground">
                            @{username}
                        </span>
                    )}
                    {role && (
                        <Badge
                            variant="secondary"
                            className="ml-auto shrink-0 px-1.5 py-0 text-[10px] font-medium"
                        >
                            {role}
                        </Badge>
                    )}
                </div>
                <span className="truncate text-xs text-muted-foreground">
                    {email}
                </span>
            </div>
        </div>
    );
}