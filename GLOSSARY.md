# RepoXplain

Web tool that fetches a public GitHub repository's file tree and generates plain-English explanations for individual source files on demand.

## Language

**Repository**:
A public GitHub codebase identified by an owner, repository name, and optional branch (defaulting to the repository's default branch), parsed from a submitted GitHub URL.
_Avoid_: Repo link, project

**File Tree**:
The filtered hierarchy of directories and files belonging to a Repository, excluding dependency, build, and VCS internals (such as `node_modules`, `.git`, and `dist`).
_Avoid_: Structure, folder map, analysis

**Explanation**:
An on-demand, plain-English brief (short summary plus role/connections bullets) for a single non-binary Repository file, generated from its path and text content.
_Avoid_: Summary, analysis, review
