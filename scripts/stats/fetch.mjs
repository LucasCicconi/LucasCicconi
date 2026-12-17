// Reads the numbers from GitHub's GraphQL API. Repository names are never stored:
// only language totals, so private projects stay private.
const API = 'https://api.github.com/graphql';

async function gql(query, variables, token) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme-stats' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  if (json.errors) throw new Error(`GitHub API: ${JSON.stringify(json.errors).slice(0, 300)}`);
  return json.data;
}

const MAIN = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionYears
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
      totalCount
      nodes { isPrivate languages(first: 20, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name } } } }
    }
  }
}`;

const yearsQuery = (years) => `query($login: String!) {
  user(login: $login) {
    ${years.map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`).join('\n    ')}
  }
}`;

export function shapeStats(login, user, yearTotals) {
  const cc = user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
  const sizes = new Map();
  for (const repo of user.repositories.nodes) {
    for (const e of repo.languages.edges) sizes.set(e.node.name, (sizes.get(e.node.name) ?? 0) + e.size);
  }
  return {
    login,
    generatedAt: new Date().toISOString(),
    firstYear: Math.min(...cc.contributionYears),
    totalAllTime: yearTotals.reduce((a, b) => a + b, 0),
    repoCount: user.repositories.totalCount,
    privateIncluded: user.repositories.nodes.some((r) => r.isPrivate),
    days,
    languages: [...sizes].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  };
}

// A token that only sees public repos (the Action's default GITHUB_TOKEN) must not
// overwrite languages and repo count that were measured with private repos included.
// The calendar is the same for any token, so it always comes from the fresh fetch.
export function mergeStats(fresh, cached) {
  if (fresh.privateIncluded || !cached?.privateIncluded) return fresh;
  return { ...fresh, repoCount: cached.repoCount, languages: cached.languages, privateIncluded: true };
}

export async function fetchStats(login, token) {
  const main = await gql(MAIN, { login }, token);
  if (!main.user) throw new Error(`GitHub user "${login}" not found`);
  const years = main.user.contributionsCollection.contributionYears;
  const yd = await gql(yearsQuery(years), { login }, token);
  const totals = years.map((y) => yd.user[`y${y}`].contributionCalendar.totalContributions);
  return shapeStats(login, main.user, totals);
}
