export function BackgroundBlobs() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="ui-drift absolute -left-[14%] -top-[18%] h-[56vh] w-[56vh] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.22),rgba(37,99,235,0.02)_70%)] blur-3xl" />
      <div className="ui-drift-alt absolute -right-[18%] top-[8%] h-[60vh] w-[60vh] rounded-full bg-[radial-gradient(circle,rgba(15,23,42,0.14),rgba(15,23,42,0.02)_70%)] blur-3xl" />
      <div className="ui-drift absolute bottom-[-32%] left-[22%] h-[64vh] w-[64vh] rounded-full bg-[radial-gradient(circle,rgba(100,116,139,0.2),rgba(100,116,139,0.03)_70%)] blur-3xl" />
    </div>
  );
}
