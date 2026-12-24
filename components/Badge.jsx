export default function Badge({ company, large = false }) {
  return (
    <span className={`badge ${company.logoOn === 'dark' ? 'dark' : ''} ${large ? 'large' : ''}`}>
      {company.logo ? <img src={company.logo} alt={large ? `${company.name} logo` : ''} /> : company.name[0]}
    </span>
  );
}
