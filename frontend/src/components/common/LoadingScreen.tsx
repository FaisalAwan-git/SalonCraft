export function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="relative mx-auto w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-primary/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin"></div>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-primary">SalonCraft</h2>
          <p className="text-sm text-muted-foreground mt-1">Loading your experience...</p>
        </div>
      </div>
    </div>
  );
}
