import { ApiError } from "@/errors";
import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect } from "react";
import { FormField, FormSubmit, useFormData } from "react-lean-forms";
import { useNavigate, useParams } from "react-router-dom";
import { NetworkResource, useNetworkJsonResource } from "react-zod-networking";

export function EditModVersion({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId, versionId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + modId,
        schema: ApiSchema.Mod
    });
    const version = useNetworkJsonResource({
        url: "/api/mod/" + modId + "/version/" + encodeURIComponent(versionId ?? ""),
        schema: ApiSchema.ModVersionDetails
    });

    const replaceFileForm = useFormData({
        file: ""
    });

    const changeVersionTagForm = useFormData({
        version: ""
    });

    useEffect(() => {
        if(version.result) {
            changeVersionTagForm.fields.version.setValue(version.result.version);
        }
    }, [ version.result ])

    useEffect(() => {
        if(!session) navigate("/");
    }, [ session ]);

    if(!version.result) return <></>;

    const modURL = "/api/mod/" + modId + "/version/" + encodeURIComponent(version.result.version);
    
    return <div className="page">
        {mod.result && version.result && <>
            <h2>Edit Version {version.result.version} for {mod.result.name}</h2>

            <fieldset>
                <legend>Replace file</legend>

                <form
                    onSubmit={async event => {
                        event.preventDefault();

                        const formData = new FormData(event.target, event.submitter);

                        const response = await NetworkResource.put(modURL + "/file", {
                            authorization: session?.token,
                            data: formData
                        });

                        if(response.error) {
                            const { type, error } = response.error;

                            if(type === ApiError.VALIDATION) {
                                replaceFileForm.getField(error.path[0])?.setError(error.message ?? "Error");
                            }
                        } else {
                            navigate("/mod/" + modId);
                        }
                    }}
                >
                    <div className={"form-field" + (replaceFileForm.fields.file.error ? " error" : "")}>
                        <label>Mod Archive File (.zip)</label>
                        <input type="file" name="file" accept=".zip" required />
                        <span className="error">{replaceFileForm.fields.file.error}</span>
                    </div>
                    <input type="submit" value="Update" />
                </form>
            </fieldset>

            <fieldset>
                <legend>Change version tag</legend>
                <form onSubmit={async (event) => {
                    event.preventDefault();

                    const response = await NetworkResource.post(modURL + "/rename", {
                        authorization: session?.token,
                        data: changeVersionTagForm.toJson()
                    });

                    if(response.error) {
                        const { type, error } = response.error;

                        if(type === ApiError.VALIDATION) {
                            changeVersionTagForm.getField(error.path[0])?.setError(error.message ?? "Error");
                        } else if(type === ApiError.VERSION_ALREADY_EXISTS) {
                            changeVersionTagForm.fields.version.setError("Version already exists");
                        }
                    } else {
                        navigate("/mod/" + modId);
                    }
                }}>
                    <FormField field={changeVersionTagForm.fields.version} displayName="Version Tag" type="text" required />
                    <FormSubmit text="Rename" />
                </form>
            </fieldset>

            <fieldset>
                <legend>Delete</legend>
                <button onClick={async () => {
                    if(confirm("Delete version " + version.result?.version + "?")) {
                        const result = await NetworkResource.del(modURL, {
                            authorization: session?.token
                        });

                        if(result.error) {
                            console.error(result.error);
                        } else {
                            navigate("/mod/" + modId);
                        }
                    }
                }}>Delete version</button>
            </fieldset>
        </>}
    </div>
}