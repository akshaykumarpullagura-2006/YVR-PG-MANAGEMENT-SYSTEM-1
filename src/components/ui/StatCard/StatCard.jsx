function StatCard({ title, value }) {
  return (
    <div className="rounded-2xl bg-white/80 backdrop-blur-lg shadow-xl p-5 w-52">
      <p className="text-sm text-slate-500">{title}</p>
      <h2 className="text-3xl font-bold text-blue-600">{value}</h2>
    </div>
  );
}

export default StatCard;