export default function Profile({ user, accounts, logout }) {
  return (
    <>
      <h1>Profile</h1>
      <div className="panel form">
        <p><b>{user.name}</b><br />{user.email}</p>
        <p className="muted">{accounts.length} account(s){user.isSystemUser && ", system user"}</p>
        {user.isSystemUser && <a href="#/add-funds">Add initial funds</a>}
        <button onClick={logout}>Log out</button>
      </div>
    </>
  )
}
