
function ProjectSelector({
    repositories,
    selectedRepository,
    onSelectRepository,
}) {
    return (
        <div className="project-selector">
            <label htmlFor="repository-select">
                SELECT PROJECT
            </label>

            <select
                id="repository-select"
                value={selectedRepository ? String(selectedRepository.id) : ""}
                onChange={(event) => {
                    const repository = repositories.find(
                        (repo) => String(repo.id) === event.target.value
                    );

                    onSelectRepository(repository || null);
                }}
                disabled={repositories.length === 0}
            >
                <option value="" disabled>
                    Select a repository
                </option>

                {repositories.map((repo) => (
                    <option key={repo.id} value={String(repo.id)}>
                        {repo.fullName}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default ProjectSelector;
